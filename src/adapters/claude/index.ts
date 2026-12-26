import { fields, label, Token, type Fields } from '../../reader/json.js'
import { add, exclude, invalid, unsupported, type Row } from '../row.js'

export class Claude {
  thread?: string
  profile: 'unknown' | 'claude-project' = 'unknown'

  read(r: Row, data: Fields, bytes: Buffer) {
    const o = r.o
    const type = label(bytes, data.type)
    if (!type) return invalid(o)
    if (!['user', 'assistant', 'progress', 'system', 'attachment'].includes(type)) return unsupported(o)
    const key = label(bytes, data.uuid)
    const thread = label(bytes, data.sessionId)
    if (!key || !thread || (this.thread && this.thread !== thread)) return invalid(o)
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
      } else if (kind === 'image' || kind === 'document') r.block('boundary')
      else r.block('unknown', undefined, 'unresolved')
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

  // Collapse machine-only edges to the nearest input. Mark divergent subtrees
  // without quadratic parent walks. A summary can restart an independent chain.
  const nearest = new Map<Row, Row | null>()
  const children = new Map<Row, Row[]>()
  for (const r of rows) {
    if (r.o.disposition !== 'candidate') continue
    let p = parents.get(r)
    const via: Row[] = []
    while (p && p.o.disposition !== 'candidate' && !nearest.has(p) && !p.o.reasons.includes('order_uncertain')) {
      via.push(p)
      p = parents.get(p)
    }
    const root = p && p.o.disposition === 'candidate' ? p : p && nearest.get(p)
    for (const v of via) nearest.set(v, root ?? null)
    if (!root) continue
    const list = children.get(root) ?? []
    list.push(r)
    children.set(root, list)
  }
  // Quarantine assistant context below a contested input as well. Otherwise a
  // generated reply in one branch could appear to prove adoption in another.
  const descendants = new Map<Row, Row[]>()
  for (const [child, parent] of parents) {
    const list = descendants.get(parent) ?? []
    list.push(child)
    descendants.set(parent, list)
  }
  const disputed = [...children.values()].filter(list => list.length > 1).flat()
  for (const r of rows) if (r.o.reasons.includes('identity_conflict')) disputed.push(r)
  for (const r of disputed) {
    if (r.o.reasons.includes('ambiguous_history')) continue
    exclude(r.o, 'ambiguous_history')
    for (const child of descendants.get(r) ?? []) disputed.push(child)
  }
}
