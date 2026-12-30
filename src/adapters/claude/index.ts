import { fields, label, Token, type Fields } from '../../reader/json.js'
import { add, exclude, invalid, unsupported, type Row } from '../row.js'

// Only known, detached envelopes. Request blobs can contain an entire message
// copy. Never descend into it, bind a parent or project a second input.
const detached = new Map<string,string[]>([
  ['api-request',['params','shapeHash','cacheControl','requestDigest','querySource','base','keep','tail','id']],
  ['api-request-blob',['hash','message']],
  ['api-request-shape',['shape','shapeHash']],
  ['mode',['mode']], ['permission-mode',['permissionMode']], ['atis-latch',['atis']],
  ['file-history-delta',['messageId','snapshotMessageId','backup','trackingPath']],
  ['cost-state',['totalCostUSD','totalAPIDuration','totalAPIDurationWithoutRetries','totalToolDuration',
    'totalDuration','totalLinesAdded','totalLinesRemoved','modelUsage','hasUnknownModelCost','startTime','modelCallCostUSD']],
  ['file-history-snapshot',['messageId','snapshot','isSnapshotUpdate']], ['ai-title',['aiTitle']]
])

export class Claude {
  thread?: string
  private metadataThread?: string
  profile: 'unknown' | 'claude-project' = 'unknown'

  read(r: Row, data: Fields, bytes: Buffer) {
    const o = r.o
    const type = label(bytes, data.type)
    if (!type) return invalid(o)
    if (type === 'custom-title' || type === 'tag' || type === 'agent_metadata') return exclude(o, 'metadata')
    const keys = detached.get(type)
    if (keys) {
      if (Object.keys(data).some(k => !['type','sessionId','timestamp'].includes(k) && !keys.includes(k))) return unsupported(o)
      if (!type.startsWith('api-request') && type !== 'file-history-snapshot' && type !== 'ai-title' &&
          data.sessionId === undefined) return invalid(o)
      if (data.sessionId !== undefined) {
        const session = label(bytes,data.sessionId)
        if (!session || (this.thread && this.thread !== session) ||
            (this.metadataThread && this.metadataThread !== session)) return invalid(o)
        this.metadataThread = session
      }
      const valid = type === 'api-request' ? fields(data.params) && (data.requestDigest || data.shapeHash) :
        type === 'api-request-blob' ? data.hash instanceof Token && fields(data.message) :
        type === 'api-request-shape' ? data.shapeHash instanceof Token && fields(data.shape) :
        type === 'cost-state' ? typeof data.totalCostUSD === 'number' :
        type === 'file-history-delta' ? label(bytes,data.messageId) && data.backup :
        type === 'file-history-snapshot' ? fields(data.snapshot) && label(bytes,data.messageId) &&
          typeof data.isSnapshotUpdate === 'boolean' : data[keys[0]!] instanceof Token
      if (!valid) add(o,'isolated_metadata')
      return exclude(o,'metadata')
    }
    if (type === 'queue-operation' || type === 'last-prompt') {
      // These can repeat prompt text. Never decode it or establish a conversation from it.
      const session = label(bytes, data.sessionId)
      if (!session || Object.keys(data).some(k => !['type','sessionId','timestamp','operation','content',
          'commandUuid','deliveryId','reason','lastPrompt','leafUuid'].includes(k)) ||
          (this.thread && session !== this.thread) || (this.metadataThread && session !== this.metadataThread)) {
        return invalid(o)
      }
      if (type === 'last-prompt') {
        if (!(data.lastPrompt instanceof Token)) return invalid(o)
      } else {
        const operation = label(bytes, data.operation)
        if (!operation || !['enqueue','dequeue','remove','popAll'].includes(operation)) return unsupported(o)
        if (data.content !== undefined && !(data.content instanceof Token) &&
            !(Array.isArray(data.content) && data.content.length && data.content.every(v => fields(v)))) return invalid(o)
      }
      this.metadataThread = session
      return exclude(o, 'metadata')
    }
    if (!['user', 'assistant', 'progress', 'system', 'attachment'].includes(type)) return unsupported(o)
    const key = label(bytes, data.uuid)
    const thread = label(bytes, data.sessionId)
    if (!key || !thread || (this.thread && this.thread !== thread)) return invalid(o)
    if (this.metadataThread && this.metadataThread !== thread) return invalid(o)
    this.thread = thread
    o.profile = this.profile = 'claude-project'
    r.key = key
    const parent = label(bytes, data.parentUuid)
    if (parent) r.parent = parent
    else if (data.parentUuid !== null) add(o, 'missing_parent')
    for (const flag of ['isMeta', 'isSidechain', 'isCompactSummary']) {
      if (data[flag] !== undefined && typeof data[flag] !== 'boolean') return invalid(o)
    }
    if (data.isSidechain || data.teamName != null || data.agentId != null) return exclude(o, 'subagent')
    if (data.forkedFrom != null) {
      r.inherited()
      return
    }
    if (data.isCompactSummary) {
      r.block('summary')
      add(o, 'summary')
      return
    }
    if (data.isMeta || type !== 'user' && type !== 'assistant') {
      r.block('generated')
      return exclude(o, 'generated')
    }
    const msg = fields(data.message)
    if (!msg || label(bytes, msg.role) !== type) return invalid(o)
    const content = msg.content
    const user = type === 'user'
    const blocks = content instanceof Token ? [content] : content
    if (!Array.isArray(blocks) || !blocks.length) return invalid(o)
    for (const part of blocks) {
      const b = fields(part)
      const kind = label(bytes, b?.type)
      if (content instanceof Token || kind === 'text') {
        const token = content instanceof Token ? content : b?.text
        if (!(token instanceof Token)) return invalid(o)
        r.block(user ? 'text' : 'assistant', token, user ? 'native' : 'machine')
      } else if (kind === (user ? 'tool_result' : 'tool_use')) {
        const call = label(bytes, user ? b?.tool_use_id : b?.id)
        const f = r.block(user ? 'result' : 'call')
        if (!user && label(bytes, b?.name) === 'AskUserQuestion') {
          const questions = fields(b?.input)?.questions
          if (Array.isArray(questions)) {
            f.questions = []
            for (const [position, question] of questions.entries()) {
              const options = fields(question)?.options
              if (Array.isArray(options)) r.question(f, position, options.length)
            }
          }
        }
        if (call) r.calls.set(f.position, call)
        else add(o, 'missing_call')
      } else if (!user && (kind === 'thinking' || kind === 'redacted_thinking')) {
        r.block('generated')
      } else if (kind === 'image' || kind === 'document') r.block('boundary')
      else {
        // Tool-specific blocks outside the paired protocol cannot prove silence or a return.
        if (kind && /(?:^|_)tool_(?:use|result)$/.test(kind)) r.opaqueTool = 'externalBlock'
        r.block('unknown', undefined, 'unresolved')
      }
    }
    if (user && r.bodies.size) {
      if (o.fragments.some(f => f.kind === 'result' || f.kind === 'unknown')) {
        add(o, 'mixed_origin')
        for (const f of o.fragments) if (f.kind === 'text') f.origin = 'unresolved'
      }
      r.candidate()
    }
  }
}

// A tool-only sibling is not an alternative human continuation. Track ancestry
// separately from physical order and never choose the last line as a branch tip.
export function chains(rows: Row[]) {
  const index = new Map<string, Row>()
  for (const r of rows) if (r.key && r.o.disposition !== 'duplicate') index.set(r.key, r)
  const parents = new Map<Row, Row>()
  for (const r of rows) {
    if (!r.parent) continue
    const p = index.get(r.parent)
    const disputed = p?.o.reasons.includes('identity_conflict')
    r.link('parent', disputed ? undefined : p, undefined, disputed)
    if (!p || disputed) add(r.o, 'missing_parent')
    if (p) parents.set(r, p)
  }
  const done = new Set<Row>()
  for (const start of rows) {
    const path = new Set<Row>()
    let node: Row | undefined = start
    while (node && !done.has(node) && !path.has(node)) {
      path.add(node)
      node = parents.get(node)
    }
    const uncertain = node && (path.has(node) || node.o.reasons.includes('order_uncertain'))
    for (const r of path) {
      done.add(r)
      if (uncertain) exclude(r.o, 'order_uncertain')
    }
  }

  // Mark each ancestor once. A competing continuation starts at the first
  // distinct edge, even when several assistant rows precede its next input.
  const leadsToInput = new Set<Row>()
  for (const r of rows) {
    if (r.o.disposition !== 'candidate') continue
    let p: Row | undefined = r
    while (p && !leadsToInput.has(p)) {
      leadsToInput.add(p)
      p = parents.get(p)
    }
  }
  const descendants = new Map<Row, Row[]>()
  for (const [child, parent] of parents) {
    const list = descendants.get(parent) ?? []
    list.push(child)
    descendants.set(parent, list)
  }
  const disputed: Row[] = []
  for (const list of descendants.values()) {
    if (list.length < 2) continue
    const branches = list.filter(child => leadsToInput.has(child))
    if (branches.length < 2) continue
    for (const branch of branches) disputed.push(branch)
  }
  for (const r of rows) if (r.o.reasons.includes('identity_conflict')) disputed.push(r)
  for (const r of disputed) {
    if (r.o.reasons.includes('ambiguous_history')) continue
    exclude(r.o, 'ambiguous_history')
    for (const child of descendants.get(r) ?? []) disputed.push(child)
  }
}
