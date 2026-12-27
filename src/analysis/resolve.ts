import type { BehaviorEvent, Clock, Direction, Ref } from '../contracts/index.js'
import { admission } from './admission.js'

// Internal, ordered semantic facts. Only the synthetic harness can establish
// these premises today. Never deserialize this type from a transcript.
type Timing = 'before' | 'after' | 'unknown'
type Meaning =
  | { kind: 'opening'; strategy: 'compare' | 'trial'; execution: Timing }
  | { kind: 'authority'; owner: 'user' | 'assistant'; viable: boolean; priorUse: Timing }
  | { kind: 'brief'; detail: 'voluntary' | 'self_contained' | 'elicited' | 'missing'; execution: Timing }
  | { kind: 'review'; schedule: 'stages' | 'final'; divisible: boolean; handoff: Timing }
export type Fact = {
  choice: number
  ref: Ref
  session?: number
  independence: number
  origin: 'direct' | 'unresolved' | 'machine'
  clock: Clock
  grade: 'strong' | 'medium' | 'weak' | 'invalid'
  // A scope identifies the same decision or work within one goal group.
  // Give uncertain boundaries one group ID before resolution.
  scopes: { goal: number; scope: number }[]
  uncertainGroup?: boolean
  selection?: { question: boolean; mapping: boolean; respondent: boolean }
  meaning: Meaning
}
type Gap = 'automation' | 'unknown_origin' | 'date_unresolved' | 'weak' | 'invalid'
  | 'question' | 'mapping' | 'respondent' | 'no_alternatives' | 'no_stages'
  | 'elicited' | 'missing' | 'after_execution' | 'order_uncertain' | 'prior_use'
  | 'handoff' | 'replaced' | 'conflict' | 'uncertain_group'

function direction(m: Meaning): Direction {
  switch (m.kind) {
    case 'opening': return { axis: 'PV', pole: m.strategy === 'compare' ? 'P' : 'V' }
    case 'authority': return { axis: 'CT', pole: m.owner === 'user' ? 'C' : 'T' }
    case 'brief': return { axis: 'DB', pole: m.detail === 'voluntary' ? 'D' : 'B' }
    case 'review': return { axis: 'SA', pole: m.schedule === 'stages' ? 'S' : 'A' }
  }
}

// Different property order or scope enumeration is not a different choice.
function identity(f: Fact) {
  const fields = (v: object) => Object.entries(v).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
  return JSON.stringify([f.independence, f.origin, f.clock.basis, f.clock.day,
    fields(f.meaning), fields(f.selection ?? {}), f.uncertainGroup ?? false,
    f.scopes.map(s => [s.goal, s.scope]).sort(([a,b], [c,d]) => a! - c! || b! - d!)])
}

// Order and scope can be established without a reliable calendar date.
// Such a change can supersede a choice but cannot contribute any weight.
type Draft = Omit<BehaviorEvent, 'day' | 'basis' | 'attribution'> & {
  date?: Pick<BehaviorEvent, 'day' | 'basis' | 'attribution'>
}
function merge(a: Draft, b: Draft) {
  if (!b.date) return
  if (b.grade === 'strong') a.grade = 'strong'
  if (a.session !== b.session) delete a.session
  for (const ref of b.refs) {
    if (!a.refs.some(r => r.file === ref.file && r.row === ref.row)) a.refs.push(ref)
  }
  if (!a.reasons.includes('reaffirmed')) a.reasons.push('reaffirmed')
}

export function resolveFacts(facts: readonly Fact[]) {
  const gaps: { choice: number; reason: Gap }[] = []
  function gap(choice: number, reason: Gap) {
    if (!gaps.some(g => g.choice === choice && g.reason === reason)) gaps.push({ choice, reason })
  }
  const candidates = new Map<string, { fact: Fact; event: Draft }>()
  const disputedDetails = new Set<string>()
  const conflicts = new Set<string>()
  const versions = new Map<string, string>()
  for (const f of facts) {
    const m = f.meaning
    const key = m.kind + '/' + f.choice
    // Inherited copies are neither new instructions nor competing originals.
    if (f.clock.basis === 'copy') {
      gap(f.choice, 'date_unresolved')
      continue
    }
    const signature = identity(f)
    if (versions.has(key) && versions.get(key) !== signature) {
      conflicts.add(key)
      gap(f.choice, 'conflict')
    }
    versions.set(key, signature)
    const check = admission(f.origin, f.clock)
    if (!check.ok) for (const reason of check.reasons) gap(f.choice, reason)
    if (f.selection) {
      for (const key of ['question', 'mapping', 'respondent'] as const) {
        if (!f.selection[key]) gap(f.choice, key)
      }
    }
    if (f.selection && !Object.values(f.selection).every(Boolean)) continue
    if (m.kind === 'brief' && (f.selection || m.detail === 'elicited')) { gap(f.choice, 'elicited'); continue }
    if (f.origin !== 'direct') {
      if (f.origin === 'unresolved' && m.kind === 'brief' && m.detail === 'voluntary' && m.execution !== 'after') {
        for (const { goal, scope } of f.scopes) disputedDetails.add([goal, scope].join('/'))
      }
      continue
    }
    if (f.grade === 'weak' || f.grade === 'invalid') { gap(f.choice, f.grade); continue }
    if (m.kind === 'authority' && !m.viable) { gap(f.choice, 'no_alternatives'); continue }
    if (m.kind === 'review' && !m.divisible) { gap(f.choice, 'no_stages'); continue }
    if (f.uncertainGroup) gap(f.choice, 'uncertain_group')
    const event: Draft = {
      choice: f.choice, independence: f.independence, refs: [f.ref], goals: [],
      ...(f.session !== undefined ? { session: f.session } : {}),
      direction: direction(m),
      ...(check.ok ? { date: { day: check.day, basis: check.basis, attribution: check.attribution } } : {}),
      grade: f.grade, reasons: f.uncertainGroup ? ['uncertain_group'] : []
    }
    if (event.date?.basis === 'write') event.reasons.push('write_fallback')
    const existing = candidates.get(key)
    if (!existing) candidates.set(key, { fact: f, event })
    else if (!conflicts.has(key)) merge(existing.event, event)
  }

  const tracks = new Map<string, { goal: number; scope: number; items: { event: Draft; m: Meaning }[] }>()
  for (const [key, { event, fact }] of candidates) {
    if (conflicts.has(key)) continue
    for (const { goal, scope } of fact.scopes) {
      const id = [event.direction.axis, goal, scope].join('/')
      const track = tracks.get(id) ?? { goal, scope, items: [] }
      track.items.push({ event: structuredClone(event), m: fact.meaning })
      tracks.set(id, track)
    }
  }

  const retained = new Map<string, Draft>()
  for (const { goal, scope, items } of tracks.values()) {
    const effective: Draft[] = []
    for (const { m, event } of items) {
      const prior = effective.at(-1)
      if (m.kind === 'brief' || m.kind === 'opening') {
        if (m.execution === 'after') { gap(event.choice, 'after_execution'); continue }
        if (m.kind === 'brief' && m.detail === 'missing') {
          gap(event.choice, 'missing')
          effective.length = 0
          break
        }
        if (m.execution === 'unknown') {
          gap(event.choice, 'order_uncertain')
          if (prior?.direction.pole === event.direction.pole) continue
          effective.length = 0
          break
        }
        if (m.kind === 'brief' && prior?.direction.pole === 'D' && event.direction.pole === 'B') continue
        if (prior) {
          if (prior.direction.pole === event.direction.pole) { merge(prior, event); continue }
          gap(prior.choice, 'replaced')
          effective.pop()
        }
      } else if (prior) {
        const timing = m.kind === 'authority' ? m.priorUse : m.handoff
        if (m.kind === 'review' && timing !== 'after' && prior.direction.pole === event.direction.pole) {
          merge(prior, event)
          continue
        }
        if (timing !== 'after') {
          effective.pop()
          if (timing === 'unknown') gap(prior.choice, m.kind === 'authority' ? 'prior_use' : 'handoff')
          else gap(prior.choice, 'replaced')
        }
      }
      effective.push(event)
    }
    // Collapse schedules only after resolving replacements inside each interval.
    const merged: Draft[] = []
    for (const event of effective) {
      const previous = merged.at(-1)
      if (previous && event.direction.axis === 'SA' && previous.direction.pole === event.direction.pole) {
        merge(previous, event)
      } else merged.push(event)
    }
    for (const event of merged) {
      if (!event.date) continue
      if (event.direction.pole === 'B' && disputedDetails.has([goal, scope].join('/'))) {
        gap(event.choice, 'missing')
        continue
      }
      const key = event.direction.axis + '/' + event.choice
      const saved = retained.get(key) ?? event
      if (saved !== event && event.reasons.includes('reaffirmed')) merge(saved, event)
      if (!saved.goals.includes(goal)) saved.goals.push(goal)
      retained.set(key, saved)
    }
  }
  const evidence: BehaviorEvent[] = []
  for (const { date, ...e } of retained.values()) {
    if (e.goals.length > 1) e.reasons.push('shared')
    if (date) evidence.push({ ...e, ...date })
  }
  return { evidence, gaps }
}
