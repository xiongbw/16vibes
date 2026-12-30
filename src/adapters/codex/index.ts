import type { Observation, Profile } from '../../contracts/index.js'
import { fields, label, Token, type Fields, type Value } from '../../reader/json.js'
import { add, exclude, invalid, natural, unsupported, type Row } from '../row.js'

function millis(v: Value | undefined): v is number {
  return natural(v) && v > 0 && v <= 8640000000000000
}
function eventClock(o: Observation, payload: Fields) {
  const { started_at_ms: start, completed_at_ms: end } = payload
  if (millis(start)) o.clock.start = start
  if (millis(end)) o.clock.completion = end
  if (start != null && !millis(start) || end != null && end !== 0 && !millis(end)
    || millis(start) && millis(end) && start > end) {
    o.clock.basis = 'unknown'
    delete o.clock.instant
    add(o, 'date_unresolved')
  } else if (millis(start) || millis(end)) {
    o.clock.instant = millis(start) ? start : end as number
    o.clock.basis = 'event'
  }
}
function text(r: Row, token: Value | undefined, elements: Value | undefined) {
  if (!(token instanceof Token)) return invalid(r.o)
  const f = r.block('text', token, 'native')
  if (elements === undefined) return
  if (!Array.isArray(elements)) return invalid(r.o)
  for (const element of elements) {
    const range = fields(fields(element)?.byte_range)
    if (!range || !natural(range.start) || !natural(range.end) || range.end < range.start) {
      add(r.o, 'invalid_span')
    } else r.range(f.position, [range.start, range.end])
  }
}

// A trigger describes the start only. A later steer can have a different origin.
function startSignal(bytes: Buffer, turn: string, value: Value | undefined): NonNullable<Observation['codexStart']> {
  if (value == null) return { signal: 'missing' }
  const a = fields(value)
  const inner = label(bytes, a?.turn_id)
  if (!a || !inner) return { signal: 'unreadable' }
  if (inner !== turn) return { signal: 'conflict' }
  const trigger = label(bytes, a.turn_trigger)
  if (a.turn_trigger != null && !trigger ||
      a.parent_turn_id != null && !label(bytes, a.parent_turn_id) ||
      a.initiating_agent_path != null && !label(bytes, a.initiating_agent_path)) {
    return { signal: 'unreadable' }
  }
  const signal = trigger === 'exec' ? 'exec' : trigger === 'automation_heartbeat_scheduled' ? 'heartbeat'
    : trigger ? 'other' : 'unset'
  return { signal, lineage: a.parent_turn_id != null || a.initiating_agent_path != null }
}

export class Codex {
  thread?: string
  profile: Profile = 'unknown'
  private channel: NonNullable<Observation['channel']> = 'unknown'
  private subagent = false
  private fork = false
  private cutoff?: number
  private previous?: number
  private brokenHeader = false

  private header(r: Row, p: Fields, bytes: Buffer) {
    const o = r.o
    if (o.row !== 1) {
      this.brokenHeader = true
      return unsupported(o, 'unsupported_mode')
    }
    const thread = label(bytes, p.id)
    const version = label(bytes, p.cli_version)
    const mode = label(bytes, p.history_mode)
    if (!thread || !version) return invalid(o)
    this.thread = thread
    if (mode === 'legacy' || mode === 'paginated') this.profile = mode
    else if (p.history_mode === undefined && ['0.104.0', '0.120.0', '0.180.0'].includes(version)
      && p.timestamp instanceof Token && p.originator instanceof Token && p.cwd instanceof Token) {
      this.profile = 'legacy'
    } else return unsupported(o, 'unsupported_mode')
    o.profile = this.profile
    const src = label(bytes, p.source)
    const category = label(bytes, p.thread_source)
    this.subagent = fields(p.source)?.subagent != null || src === 'subagent' || category === 'subagent'
      || p.parent_thread_id != null || p.subagent_history_start_ordinal != null
      || p.agent_role != null || p.agent_type != null
      || p.agent_path != null || p.agent_nickname != null
    if (this.subagent) return exclude(o, 'subagent')
    this.channel = src === 'exec' || src === 'mcp' || fields(p.source)?.internal != null
      || (p.thread_source != null && category !== 'user') ? 'automated'
      : src === 'cli' || src === 'vscode' ? src : 'unknown'
    o.channel = this.channel
    this.fork = p.forked_from_id != null || p.forked_from_ordinal_exclusive != null
    if (this.fork && label(bytes, p.forked_from_id) && natural(p.forked_from_ordinal_exclusive)) {
      this.cutoff = p.forked_from_ordinal_exclusive
    }
    r.forked = this.fork
    if (p.history_base != null) {
      const base = fields(p.history_base)
      const id = label(bytes, base?.thread_id)
      r.base = id && natural(base?.end_ordinal_exclusive) && natural(base?.end_byte_offset)
        ? { id, end:base.end_ordinal_exclusive, offset:base.end_byte_offset } : null
    }
    if (this.fork || p.history_base != null) {
      r.link('inheritance')
      if (p.history_base == null) add(o, 'missing_parent')
    }
  }

  read(r: Row, data: Fields, bytes: Buffer) {
    const o = r.o
    const p = fields(data.payload)
    const type = label(bytes, data.type)
    if (!p || !type) return invalid(o)
    if (natural(data.ordinal)) {
      o.ordinal = data.ordinal
      if (this.previous !== undefined && data.ordinal <= this.previous) add(o, 'order_uncertain')
      this.previous = data.ordinal
    } else if (data.ordinal !== undefined) add(o, 'order_uncertain')
    if (type === 'session_meta') return this.header(r, p, bytes)
    if (this.profile === 'unknown') return unsupported(o, this.thread ? 'unsupported_mode' : 'missing_header')
    if (this.subagent) return exclude(o, 'subagent')
    o.channel = this.channel
    const kind = label(bytes, p.type)
    const item = type === 'event_msg' && kind === 'item_completed' ? fields(p.item) : undefined
    const itemType = label(bytes, item?.type)
    const completedMessage = itemType === 'UserMessage' || itemType === 'AgentMessage'
    const scoped = type === 'event_msg' || type === 'turn_context' || type === 'response_item'
    if (scoped && (completedMessage || p.thread_id !== undefined) &&
        label(bytes, p.thread_id) !== this.thread) return invalid(o)
    if (type === 'turn_context' && p.turn_id != null) {
      const turn = label(bytes, p.turn_id)
      if (!turn) return invalid(o)
      r.turn = turn
    }
    // Keep the scoped key even when origin flags below suppress the body.
    // Otherwise a later copy or generated variant cannot dispute an original.
    if (this.profile === 'paginated' && itemType === 'UserMessage') {
      const key = label(bytes, item?.id)
      if (key) r.key = key
    }
    const meta = fields(data.metadata)
    if (natural(meta?.user_input_order)) o.inputOrder = meta.user_input_order
    if (data.metadata != null && !meta) return invalid(o)
    for (const flag of ['compaction_output','harness_authored_configuration','inherited_user_message']) {
      if (meta?.[flag] !== undefined && typeof meta[flag] !== 'boolean') return invalid(o)
    }
    if (meta?.inherited_user_message === true || this.fork && this.cutoff !== undefined &&
        o.ordinal !== undefined && o.ordinal < this.cutoff) return r.inherited()
    if (this.fork && (this.cutoff === undefined || o.ordinal === undefined)) return exclude(o, 'ambiguous_history')
    if (meta?.compaction_output || meta?.harness_authored_configuration) {
      r.block('generated')
      return exclude(o, 'generated')
    }
    if (type === 'compacted') {
      r.block('summary')
      return add(o, 'summary')
    }
    if (type === 'turn_context') return
    // Auxiliary envelopes are opaque boundaries. Never project their contents
    // as dialogue or join adjacent scenes across them.
    if (type === 'world_state') {
      if (typeof p.full !== 'boolean' || !fields(p.state)) return invalid(o)
      r.block('boundary')
      return
    }
    // Only event and response payloads require a nested discriminator.
    // Accounting records can occur inside a turn. Keep their physical
    // ordinal and turn constraint without projecting any text or totals.
    if (type === 'token_usage_record' || type === 'dynamic_tools_updated') {
      if (label(bytes, p.thread_id) !== this.thread) return invalid(o)
      if (type === 'dynamic_tools_updated') {
        if (!Array.isArray(p.tools)) return invalid(o)
      } else {
        const turn = label(bytes, p.turn_id)
        if (!turn || !fields(p.usage) || !fields(p.turn_token_usage) || !fields(p.thread_token_usage)) return invalid(o)
        r.turn = turn
      }
      return add(o, 'metadata')
    }
    if (type !== 'event_msg' && type !== 'response_item') return unsupported(o, 'unknown_record')
    if (!kind) return invalid(o)
    if (type === 'response_item') {
      if (kind === 'additional_tools') {
        if (!label(bytes, p.id) || !Array.isArray(p.tools)) return invalid(o)
        r.block('boundary')
        return
      }
      if (kind === 'web_search_call') {
        r.opaqueTool = 'searchActivity'
        if (p.action != null && !fields(p.action) || p.status != null && !(p.status instanceof Token)) return invalid(o)
        r.block('boundary')
        return
      }
      const custom = kind === 'custom_tool_call' || kind === 'custom_tool_call_output'
      if (custom || kind === 'function_call' || kind === 'function_call_output') {
        const call = label(bytes, p.call_id)
        const output = kind.endsWith('_output')
        if (custom && (!call || (output
          ? !(p.output instanceof Token) && !Array.isArray(p.output)
          : !(p.name instanceof Token) || !(p.input instanceof Token)))) return invalid(o)
        r.block(output ? 'result' : 'call')
        // A function result cannot establish a return for a custom tool.
        if (call) r.calls.set(0, (custom ? 'custom:' : 'function:') + call)
        else add(o, 'missing_call')
        return
      }
      if (kind === 'reasoning') { r.block('generated'); return }
      if (kind !== 'message') return unsupported(o)
      if (!Array.isArray(p.content)) return invalid(o)
      const role = label(bytes, p.role)
      if (role === 'user') {
        r.link('view')
        add(o, 'unlinked_view')
      }
      for (const part of p.content) {
        const b = fields(part)
        if (role === 'assistant' && label(bytes, b?.type) === 'output_text' && b?.text instanceof Token) {
          r.block('assistant', b.text)
        } else r.block('generated')
      }
      return
    }
    const turn = label(bytes, p.turn_id)
    if (turn) r.turn = turn
    if (kind === 'agent_reasoning' || kind === 'agent_reasoning_raw_content') {
      if (p.turn_id !== undefined && !turn || Object.keys(p).some(k =>
        !['type','text','thread_id','turn_id'].includes(k))) return invalid(o)
      if (!(p.text instanceof Token)) add(o,'isolated_metadata')
      r.block('generated')
      return
    }
    if (kind === 'thread_settings_applied' || kind === 'raw_response_completed') {
      if (kind === 'thread_settings_applied'
        ? label(bytes, p.thread_id) !== this.thread || !fields(p.thread_settings)
        : !label(bytes, p.response_id)) return invalid(o)
      r.block('boundary')
      return
    }
    if (kind === 'token_count') {
      if (p.info != null && !fields(p.info) || p.rate_limits != null && !fields(p.rate_limits)) return invalid(o)
      return add(o, 'metadata')
    }
    if (kind === 'turn_aborted') {
      const reason = label(bytes,p.reason)
      if (!reason || !['interrupted','replaced','review_ended','budget_limited'].includes(reason) ||
          Object.keys(p).some(k => !['type','thread_id','turn_id','root_turn_id','client_turn_id','reason',
            'error','started_at','completed_at','duration_ms'].includes(k)) ||
          ['turn_id','root_turn_id','client_turn_id'].some(k => p[k] != null && !label(bytes,p[k])) ||
          ['started_at','completed_at','duration_ms'].some(k => p[k] != null && !natural(p[k])) ||
          p.error != null && !fields(p.error)) return invalid(o)
      r.action = 'abort'
      r.block('boundary')
      return
    }
    if (kind === 'thread_rolled_back') {
      r.action = 'rollback'
      if (!natural(p.num_turns) || !p.num_turns) return invalid(o)
      r.rollback = p.num_turns
      return
    }
    if (['task_started', 'turn_started', 'task_complete', 'turn_complete'].includes(kind)) {
      if (!turn) return invalid(o)
      r.action = kind.endsWith('started') ? 'start' : 'end'
      if (r.action === 'start') o.codexStart = startSignal(bytes, turn, p.turn_attribution)
      return
    }
    if (kind === 'agent_message') {
      if (!(p.message instanceof Token)) return invalid(o)
      r.block('assistant', p.message)
      return
    }
    if (kind === 'user_message' && this.profile === 'legacy') {
      text(r, p.message, p.text_elements)
      for (const name of ['images', 'local_images', 'file_ids', 'audio', 'local_audio']) {
        const items = p[name]
        if (Array.isArray(items)) for (const _ of items) r.block('boundary')
      }
    } else if (kind === 'item_completed') {
      if (!item || !itemType) return invalid(o)
      if (itemType !== 'UserMessage') {
        // A completed item can mirror a call. Its envelope alone cannot prove a pair.
        if (itemType === 'McpToolCall') r.opaqueTool = 'mcpItem'
        if (itemType === 'ImageView') r.opaqueTool = 'imageItem'
        if (itemType === 'CommandExecution') r.opaqueTool = 'executionItem'
        if (itemType === 'FileChange') r.opaqueTool = 'fileItem'
        if (itemType === 'FunctionCallOutput') r.opaqueTool = 'outputMirror'
        // Older command/file mirrors can lack scope. Keep the tool vote
        // open without dropping unrelated dialogue. Explicit conflicts fail above.
        if (r.opaqueTool && (!turn || !p.thread_id || !label(bytes,item.id))) r.opaqueTool = 'unscopedItem'
        if (['Extension','ImageView','McpToolCall','ContextCompaction'].includes(itemType)) {
          if (!turn || label(bytes, p.thread_id) !== this.thread || !label(bytes, item.id)) return invalid(o)
          if (itemType === 'ContextCompaction') {
            r.block('summary')
            return add(o, 'summary')
          }
          r.block('boundary')
          return
        }
        if (itemType === 'AgentMessage' && Array.isArray(item.content)) {
          for (const b of item.content) {
            const token = fields(b)?.text
            if (token instanceof Token) r.block('assistant', token)
            else r.block('unknown')
          }
        } else if (['Plan','HookPrompt','Reasoning','CommandExecution','FileChange','FunctionCallOutput'].includes(itemType)) {
          r.block(itemType === 'FunctionCallOutput' ? 'result' : 'generated')
        } else unsupported(o)
        return
      }
      if (this.profile !== 'paginated') return unsupported(o)
      if (!r.key || !turn || !Array.isArray(item.content) || !item.content.length) return invalid(o)
      eventClock(o, p)
      for (const part of item.content) {
        const b = fields(part)
        const tag = label(bytes, b?.type)
        if (tag === 'text') text(r, b?.text, b?.text_elements)
        else if (tag && ['image', 'local_image', 'audio', 'local_audio'].includes(tag)) r.block('boundary')
        else r.block('unknown', undefined, 'unresolved')
      }
    } else return unsupported(o)
    r.action = 'input'
    if (this.channel === 'automated' || p.is_system === true || meta?.is_system === true) return exclude(o, 'automation')
    if (r.bodies.size) {
      r.candidate()
      if (o.clock.basis === 'write') add(o, 'write_fallback')
    }
  }

  finish(rows: Row[]) {
    if (this.brokenHeader) for (const r of rows) {
      if (r.o.disposition !== 'invalid') unsupported(r.o, 'unsupported_mode')
    }
  }
}
