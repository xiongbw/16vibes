import { fields, label, Token, type Fields } from '../../reader/json.js'
import { add, exclude, invalid, unsupported, type Row } from '../row.js'

// Only known, detached envelopes. Request blobs can contain an entire message
// copy. Never descend into it, bind a parent or project a second input.
const detached = new Map<string,string[]>([
  ['api-request',['params','shapeHash','cacheControl','requestDigest','querySource','base','keep','tail','id',
    'version','echoWireToolInputs','account','thread']],
  ['api-request-blob',['hash','message']],
  ['api-request-shape',['shape','shapeHash','version']],
  ['api-request-route',['credential','provider']],
  ['session-owner',['accountUuid','organizationUuid','via']],
  ['tools-used',['tools']],
  ['data-flow-records',['v','records','snapshot']],
  ['data-flow-incomplete',['v','codes']],
  ['artifact-comment-monitor',['artifacts','v']],
  ['artifact-autoreact-ledger',['artifacts','v','accountUuid']],
  ['agent-setting',['agentSetting']], ['ended-by-model',[]],
  ['frame-link',['frameId','frameUrl']], ['memory-mode',['memoryMode']],
  ['isolation-latch',['isolation']], ['denial-counts',['counts','denialCounts']],
  ['mode',['mode']], ['permission-mode',['permissionMode']], ['atis-latch',['atis']],
  ['file-history-delta',['messageId','snapshotMessageId','backup','trackingPath']],
  ['cost-state',['totalCostUSD','totalAPIDuration','totalAPIDurationWithoutRetries','totalToolDuration',
    'totalDuration','totalLinesAdded','totalLinesRemoved','modelUsage','hasUnknownModelCost','startTime','modelCallCostUSD']],
  ['file-history-snapshot',['messageId','snapshot','isSnapshotUpdate']], ['ai-title',['aiTitle']]
])

const optionalSession = new Set(['api-request','api-request-shape','api-request-blob',
  'file-history-snapshot','file-history-delta','ai-title'])

// Check auxiliary values only after the envelope and scope have passed.
// An unreadable value can never turn a copy into a dialogue record.
function validAuxiliary(type:string, data:Fields, bytes:Buffer) {
  switch (type) {
    case 'api-request-route': return data.provider instanceof Token
    case 'session-owner': return data.accountUuid instanceof Token
    case 'tools-used': return Array.isArray(data.tools)
    case 'data-flow-records': return Array.isArray(data.records)
    case 'data-flow-incomplete': return Array.isArray(data.codes)
    case 'artifact-comment-monitor':
    case 'artifact-autoreact-ledger': return data.artifacts != null
    case 'api-request': return !!fields(data.params) && (data.requestDigest instanceof Token || data.shapeHash instanceof Token)
    case 'api-request-blob': return data.hash instanceof Token && !!fields(data.message)
    case 'api-request-shape': return data.shapeHash instanceof Token && !!fields(data.shape)
    case 'cost-state': return typeof data.totalCostUSD === 'number'
    case 'file-history-delta': return !!label(bytes,data.messageId) && data.backup != null
    case 'file-history-snapshot': return !!fields(data.snapshot) && !!label(bytes,data.messageId) &&
      typeof data.isSnapshotUpdate === 'boolean'
    case 'permission-mode': return data.permissionMode instanceof Token
    case 'agent-setting': return data.agentSetting instanceof Token
    case 'ended-by-model': return data.timestamp instanceof Token
    case 'frame-link': return data.frameId instanceof Token
    case 'memory-mode': return data.memoryMode instanceof Token
    case 'isolation-latch': return data.isolation != null
    case 'denial-counts': return data.counts != null || data.denialCounts != null
    case 'mode': return data.mode instanceof Token
    case 'atis-latch': return data.atis instanceof Token
    case 'ai-title': return data.aiTitle instanceof Token
    default: return false
  }
}

// An allowlisted preview extension is scalar. It can describe the display
// value but cannot supply a parent, another message, or a session identity.
function previewExtension(key:string, data:Fields) {
  const value = data[key]
  switch (key) {
    case 'version': return value instanceof Token || (typeof value === 'number' && Number.isSafeInteger(value))
    case 'lastPromptHash': case 'preview': case 'display': return value instanceof Token
    case 'truncated': case 'isTruncated': return typeof value === 'boolean'
    case 'length': case 'originalLength': return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    default: return false
  }
}

type Issue = 'promptHeadMatch' | 'promptHeadUnproven' | 'promptOldHead' | 'promptNoHead' |
  'promptUnknownHead' | 'promptBrokenChain' | 'promptSafe' | 'promptMissing' | 'promptInvalid' | 'promptExtra' | 'promptConflict' | 'promptContent' |
  'promptLinked' | 'requestScope' | 'requestExtra' | 'ownerConflict'

export class Claude {
  constructor(private readonly note?: (issue:Issue) => void) {}
  private pendingPrompt = false
  // A picker pointer may repeat the only proven head, never choose a branch.
  // Track continuity independently of the pointer and of the scoring window.
  private head: string | undefined
  private linear = true
  private readonly seen = new Set<string>()
  private readonly owners = new Map<string,string>()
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
      const request = type === 'api-request' || type === 'api-request-shape'
      const unexpected = Object.keys(data).filter(k => !['type','sessionId','timestamp'].includes(k) && !keys.includes(k))
      if (unexpected.length) {
        if (request) this.note?.(unexpected.some(k => ['agentId','isSidechain','teamName','forkedFrom','uuid',
          'parentUuid','logicalParentUuid','message','threadId'].includes(k)) ? 'requestScope' : 'requestExtra')
        return unsupported(o)
      }
      // A request's thread descriptor is not the transcript session. Never
      // accept nested identity or ancestry information as a harmless extension.
      if (type === 'api-request' && data.thread != null) {
        const scope = fields(data.thread)
        if (!scope || !(scope.type instanceof Token) || Object.keys(scope).some(k => k !== 'type')) {
          this.note?.('requestScope')
          return unsupported(o)
        }
      }
      if (!optionalSession.has(type) && data.sessionId === undefined) return invalid(o)
      if (data.sessionId !== undefined) {
        const session = label(bytes,data.sessionId)
        if (!session || (this.thread && this.thread !== session) ||
            (this.metadataThread && this.metadataThread !== session)) return invalid(o)
        this.metadataThread = session
      }
      if (type === 'session-owner' || type === 'artifact-autoreact-ledger') {
        for (const key of ['accountUuid','organizationUuid']) {
          if (data[key] == null) continue
          const owner = label(bytes,data[key])
          if (!owner || (this.owners.has(key) && this.owners.get(key) !== owner)) {
            this.note?.('ownerConflict')
            return invalid(o)
          }
          this.owners.set(key,owner)
        }
      }
      if (!validAuxiliary(type,data,bytes)) add(o,'isolated_metadata')
      return exclude(o,'metadata')
    }
    if (type === 'last-prompt') {
      const session = label(bytes,data.sessionId)
      const extra = Object.keys(data).filter(k => !['type','sessionId','timestamp','lastPrompt','leafUuid'].includes(k))
      const conflict = session && ((this.thread && session !== this.thread) ||
        (this.metadataThread && session !== this.metadataThread))
      if (!session) this.note?.(data.sessionId === undefined ? 'promptMissing' : 'promptInvalid')
      if (conflict) this.note?.('promptConflict')
      const pointer = extra.includes('explicit') || extra.includes('rewound')
      const display = extra.filter(k => k !== 'explicit' && k !== 'rewound')
      const unexpected = display.filter(k => !previewExtension(k,data))
      if (display.length > unexpected.length) this.note?.('promptSafe')
      if (unexpected.length) this.note?.(unexpected.some(k => ['uuid','parentUuid','logicalParentUuid','message','forkedFrom',
        'agentId','isSidechain','teamName','threadId','parentSessionId','sourceSessionId','isCompactSummary',
        'isMeta','role','content','session_id','turnId'].includes(k)) ? 'promptLinked' : 'promptExtra')
      if (!(data.lastPrompt instanceof Token)) this.note?.('promptContent')
      if (!session || conflict || unexpected.length || (data.leafUuid != null && !label(bytes,data.leafUuid)))
        return invalid(o)
      if (pointer) {
        const leaf = label(bytes,data.leafUuid)
        if (data.lastPrompt !== undefined || typeof data.explicit !== 'boolean' ||
            (data.rewound !== undefined && data.rewound !== false) ||
            !this.linear || !leaf || leaf !== this.head) {
          this.note?.('promptHeadUnproven')
          if (!leaf) this.note?.('promptNoHead')
          else if (!this.seen.has(leaf)) this.note?.('promptUnknownHead')
          else if (leaf !== this.head) this.note?.('promptOldHead')
          if (!this.linear) this.note?.('promptBrokenChain')
          return invalid(o)
        }
        this.note?.('promptHeadMatch')
      }
      // A detached picker preview is never a dialogue event, even if its
      // display value looks like a message. Do not descend into it.
      if (!(data.lastPrompt instanceof Token)) {
        if (typeof data.lastPrompt === 'number' || typeof data.lastPrompt === 'boolean') return invalid(o)
        if (!pointer) add(o,'isolated_metadata')
      }
      this.pendingPrompt = !this.thread
      this.metadataThread = session
      return exclude(o,'metadata')
    }
    if (type === 'queue-operation') {
      const session = label(bytes, data.sessionId)
      if (!session || Object.keys(data).some(k => !['type','sessionId','timestamp','operation','content',
          'commandUuid','deliveryId','reason','lastPrompt','leafUuid'].includes(k)) ||
          (this.thread && session !== this.thread) || (this.metadataThread && session !== this.metadataThread)) {
        return invalid(o)
      }
      const operation = label(bytes, data.operation)
      if (!operation || !['enqueue','dequeue','remove','popAll'].includes(operation)) return unsupported(o)
      if (data.content !== undefined && !(data.content instanceof Token) &&
          !(Array.isArray(data.content) && data.content.length && data.content.every(v => fields(v)))) return invalid(o)
      this.metadataThread = session
      return exclude(o, 'metadata')
    }
    if (!['user', 'assistant', 'progress', 'system', 'attachment'].includes(type)) return unsupported(o)
    const key = label(bytes, data.uuid)
    const thread = label(bytes, data.sessionId)
    if (!key || !thread || (this.thread && this.thread !== thread)) return invalid(o)
    if (this.metadataThread && this.metadataThread !== thread) {
      if (this.pendingPrompt) this.note?.('promptConflict')
      this.pendingPrompt = false
      return invalid(o)
    }
    this.pendingPrompt = false
    this.thread = thread
    o.profile = this.profile = 'claude-project'
    r.key = key
    const parent = label(bytes, data.parentUuid)
    if (parent) r.parent = parent
    else if (data.parentUuid !== null) add(o, 'missing_parent')
    for (const flag of ['isMeta', 'isSidechain', 'isCompactSummary']) {
      if (data[flag] !== undefined && typeof data[flag] !== 'boolean') return invalid(o)
    }
    if (this.seen.has(key) || (this.head ? parent !== this.head : data.parentUuid !== null) ||
        data.isSidechain || data.teamName != null || data.agentId != null || data.forkedFrom != null ||
        data.isCompactSummary || data.logicalParentUuid != null) this.linear = false
    this.seen.add(key)
    this.head = key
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
