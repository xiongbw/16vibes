import type { Fragment, Link, Observation, Profile, Reason, Ref, Source } from '../contracts/index.js'
import type { Token, Value } from '../reader/json.js'
import type { Budget } from '../reader/extent.js'

export function ref(o: Ref): Ref { return { file: o.file, row: o.row } }
export function add(o: Observation, reason: Reason) {
  if (!o.reasons.includes(reason)) o.reasons.push(reason)
}
export function exclude(o: Observation, reason: Reason) {
  if (o.disposition === 'candidate' || o.disposition === 'context') o.disposition = 'excluded'
  add(o, reason)
}
export function unsupported(o: Observation, reason: Reason = 'unknown_event') {
  o.disposition = 'unsupported'
  add(o, reason)
}
export function invalid(o: Observation, reason: Reason = 'invalid_shape') {
  o.disposition = 'invalid'
  add(o, reason)
}
export function natural(v: Value | undefined): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0
}

// Tokens are offsets only. Source keys and checksums never cross the observation boundary.
export class Row {
  readonly o: Observation
  readonly bodies = new Map<number, Token>()
  readonly calls = new Map<number, string>()
  readonly ranges = new Map<number, [number, number][]>()
  opaqueTool?: 'searchActivity' | 'executionItem' | 'fileItem' | 'mcpItem' | 'imageItem' | 'externalBlock' | 'outputMirror' | 'unscopedItem'
  key?: string
  parent?: string
  turn?: string
  action?: 'start' | 'end' | 'input' | 'abort' | 'rollback'
  rollback?: number
  base?: { id: string; end: number; offset: number } | null
  forked = false
  signature = ''
  identity = ''
  constructor(file: number, row: number, source: Source, profile: Profile,
    readonly offset: number, readonly length: number, private budget: Budget) {
    budget.charge(1)
    this.o = { type: 'observation', file, row, source, profile, clock: { basis: 'unknown' },
      disposition: 'context', fragments: [], links: [], reasons: [] }
  }
  block(kind: Fragment['kind'], body?: Token, origin: Fragment['origin'] = 'machine') {
    this.budget.charge(1)
    const position = this.o.fragments.length
    const f: Fragment = { position, kind, origin, reasons: [] }
    this.o.fragments.push(f)
    if (body) this.bodies.set(position, body)
    if (kind === 'unknown') {
      add(this.o, 'unknown_block')
      f.reasons.push('unknown_block')
    }
    return f
  }
  question(f: Fragment, position: number, options: number) {
    this.budget.charge(1)
    f.questions?.push({ position, options })
  }
  range(block: number, pair: [number, number]) {
    this.budget.charge(1)
    const spans = this.ranges.get(block) ?? []
    spans.push(pair)
    this.ranges.set(block, spans)
  }
  link(kind: Link['kind'], target?: Row, block?: number, conflict = false) {
    this.budget.charge(1)
    this.o.links.push({ kind, state: conflict ? 'conflicting' : target ? 'confirmed' : 'unresolved',
      ...(target ? { target: ref(target.o) } : {}), ...(block !== undefined ? { block } : {}) })
  }
  candidate() {
    if (this.o.disposition !== 'context') return
    this.o.disposition = 'candidate'
    add(this.o, 'unknown_origin')
    for (const f of this.o.fragments) if (f.kind === 'text') f.reasons.push('unknown_origin')
  }
  inherited() {
    this.o.clock.basis = 'copy'
    exclude(this.o, 'inherited')
    this.link('inheritance')
  }
}

export function calls(rows: Row[]) {
  const byId = new Map<string, { row: Row; slot: number } | null>()
  for (const r of rows) {
    for (const [n, id] of r.calls) {
      if (r.o.fragments[n]?.kind !== 'call' || r.o.disposition !== 'context') continue
      byId.set(id, byId.has(id) ? null : { row: r, slot: n })
    }
  }
  for (const r of rows) {
    for (const [n, id] of r.calls) {
      if (r.o.fragments[n]?.kind !== 'result') continue
      const call = byId.get(id)
      r.link('call', call?.row, n, call === null)
      if (!call) add(r.o, 'missing_call')
      else if (call.row.o.fragments[call.slot]?.questions) {
        r.link('answer', undefined, n)
        r.o.fragments[n]!.reasons.push('unknown_origin')
        add(r.o, 'unknown_origin')
      }
    }
  }
}
