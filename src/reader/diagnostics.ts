import type { Observation } from '../contracts/index.js'
import { fields, label, type Fields } from './json.js'

// Only fixed counters cross the reader boundary. Never key a report by a log value.
export function counters() {
  return {
    candidates:0, eligible:0, participating:0, used:0,
    snapshots:0, titles:0, reasoning:0, isolated:0, large:0, sizeLimit:0,
    unknownEvent:0, invalidShape:0, unknownBlock:0,
    snapshotIssue:0, attribution:0, summary:0, clientState:0, toolEvent:0, turnEvent:0,
    identityFields:0, roleFields:0, contentFields:0,
    queue:0, user:0, assistant:0, system:0, linked:0, unlinked:0,
    event:0, completed:0, response:0, header:0, other:0,
    toolBlock:0, inputBlock:0, otherBlock:0,
    short:0, opaque:0, incomplete:0, sparse:0
  }
}
export type Counters = ReturnType<typeof counters>

export function diagnose(c: Counters, o: Observation, data?: Fields, bytes?: Buffer | null, opaqueTool?: boolean) {
  if (o.disposition === 'candidate') c.candidates++
  if (o.reasons.includes('size_limit')) c.sizeLimit++
  if (bytes && bytes.length > 4 * 1024 ** 2) c.large++
  const invalid = o.reasons.includes('invalid_shape')
  const unknown = o.reasons.includes('unknown_event') || o.reasons.includes('unknown_record')
  if (invalid) c.invalidShape++
  if (unknown) c.unknownEvent++
  if (!data || !bytes) {
    if (invalid) c.other++
    return
  }
  const type = label(bytes,data.type)
  const payload = fields(data.payload)
  const kind = label(bytes,payload?.type)
  if (o.reasons.includes('unknown_block')) {
    c.unknownBlock++
    if (type === 'user' || label(bytes,fields(payload?.item)?.type) === 'UserMessage') c.inputBlock++
    else if (opaqueTool || o.fragments.some(f => f.kind === 'call' || f.kind === 'result')) c.toolBlock++
    else c.otherBlock++
  }
  if (invalid || unknown) {
    if (o.source === 'claude') {
      if (invalid && (type === 'user' || type === 'assistant')) {
        if (!label(bytes,data.uuid) || !label(bytes,data.sessionId)) c.identityFields++
        else if (label(bytes,fields(data.message)?.role) !== type) c.roleFields++
        else if (!fields(data.message)?.content) c.contentFields++
      }
      if (type === 'file-history-snapshot' || type === 'ai-title') c.snapshotIssue++
      else if (type === 'attribution-snapshot') c.attribution++
      else if (type === 'summary') c.summary++
      else if (type && ['permission-mode','agent-name','agent-color','pr-link','worktree-state'].includes(type)) c.clientState++
      else if (type === 'queue-operation' || type === 'last-prompt') c.queue++
      else if (type === 'user') c.user++
      else if (type === 'assistant') c.assistant++
      else if (type === 'system' || type === 'progress' || type === 'attachment') c.system++
      else if ('uuid' in data || 'parentUuid' in data || 'message' in data) c.linked++
      else c.unlinked++
    } else if (kind && ['exec_command_begin','exec_command_end','mcp_tool_call_begin','mcp_tool_call_end',
      'image_generation_call','local_shell_call','tool_search_call','tool_search_output'].includes(kind)) c.toolEvent++
    else if (kind && ['turn_aborted','thread_rolled_back','turn_started','turn_complete','task_started','task_complete'].includes(kind)) c.turnEvent++
    else if (type === 'event_msg') {
      if (kind === 'item_completed') c.completed++
      else c.event++
    } else if (type === 'response_item') c.response++
    else if (type === 'session_meta') c.header++
    else c.other++
    return
  }
  if (o.source === 'claude') {
    if (type === 'file-history-snapshot') c.snapshots++
    if (type === 'ai-title') c.titles++
    if (type === 'assistant') {
      const parts = fields(data.message)?.content
      if (Array.isArray(parts) && parts.some(b => {
        const tag = label(bytes,fields(b)?.type)
        return tag === 'thinking' || tag === 'redacted_thinking'
      })) c.reasoning++
    }
  } else if (type === 'event_msg' && (kind === 'agent_reasoning' || kind === 'agent_reasoning_raw_content')) c.reasoning++
  if (o.reasons.includes('isolated_metadata')) c.isolated++
}
