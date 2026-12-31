import type { Axis, BehaviorEvent } from '../contracts/index.js'
import { Fraction, one, zero } from './fraction.js'

export type Side = 'LEFT' | 'RIGHT'
export type State = Side | 'BALANCED' | 'INSUFFICIENT'
export type Cutoff = 55 | 60
type Part = { goal: number; event: BehaviorEvent; weight: Fraction; side: Side }

// A shared choice can have many edges, but can witness only one goal.
// Augment existing assignments so iteration order never decides the count.
function support(parts: Part[]) {
  const edges = new Map<number, Set<number>>()
  for (const { goal, event } of parts) {
    const sources = edges.get(goal) ?? new Set<number>()
    sources.add(event.independence)
    edges.set(goal, sources)
  }
  const matched = new Map<number, number>()
  function assign(goal: number, seen: Set<number>): boolean {
    for (const source of edges.get(goal)!) {
      if (seen.has(source)) continue
      seen.add(source)
      const previous = matched.get(source)
      if (previous === undefined || assign(previous, seen)) {
        matched.set(source, goal)
        return true
      }
    }
    return false
  }
  for (const goal of edges.keys()) assign(goal, new Set())
  return matched.size
}

function allocate(axis: Axis, events: readonly BehaviorEvent[]) {
  const parts: Part[] = []
  const seen = new Set<number>()
  for (const event of events) {
    if (event.direction.axis !== axis) continue
    const goals = new Set(event.goals)
    if (!goals.size || seen.has(event.choice)) throw new Error('unresolved_choice')
    seen.add(event.choice)
    const weight = new Fraction(event.grade === 'strong' ? 2 : 1, 2 * goals.size)
    const side = axis[0] === event.direction.pole ? 'LEFT' : 'RIGHT'
    for (const goal of goals) parts.push({ event, weight, goal, side })
  }
  return parts
}

function totals(parts: Pick<Part, 'goal' | 'weight' | 'side'>[], cutoff: Cutoff) {
  const groups = new Map<number, { x: Fraction; y: Fraction }>()
  for (const { goal, weight, side } of parts) {
    const group = groups.get(goal) ?? { x: zero, y: zero }
    if (side === 'LEFT') group.x = group.x.plus(weight)
    else group.y = group.y.plus(weight)
    groups.set(goal, group)
  }
  let left = zero, right = zero
  const contributions = [...groups].sort(([a], [b]) => a - b).map(([goal, { x, y }]) => {
    const sum = x.plus(y)
    const cap = sum.atLeast(1) ? sum : one
    const l = x.over(cap), r = y.over(cap)
    left = left.plus(l)
    right = right.plus(r)
    return { goal, x, y, left: l, right: r }
  })
  const weight = left.plus(right)
  const denominator = weight.plus(new Fraction(2))
  const share = weight.n ? left.plus(one).over(denominator) : null
  const opposite = weight.n ? right.plus(one).over(denominator) : null
  const direction = share?.atLeast(cutoff, 100) ? 'LEFT' as const
    : opposite?.atLeast(cutoff, 100) ? 'RIGHT' as const : 'BALANCED' as const
  return { left, right, weight, share, opposite, direction, contributions }
}

function calculate(parts: Part[], cutoff: Cutoff) {
  const { left, right, weight, share, opposite, direction, contributions } = totals(parts, cutoff)
  const dates = [...new Set(parts.map(p => p.event.day))].sort()
  const independent = support(parts)
  const leftSupport = support(parts.filter(p => p.side === 'LEFT'))
  const rightSupport = support(parts.filter(p => p.side === 'RIGHT'))
  const failed: ('weight' | 'goals' | 'dates' | 'support')[] = []
  if (!weight.atLeast(4)) failed.push('weight')
  if (independent < 3) failed.push('goals')
  if (dates.length < 2) failed.push('dates')
  if ((direction === 'LEFT' && leftSupport < 2) || (direction === 'RIGHT' && rightSupport < 2)) failed.push('support')
  const state: State = failed.length ? 'INSUFFICIENT' : direction
  const base = { state, failed, left, right, weight, share, opposite, dates, independent, leftSupport, rightSupport }
  return { base, direction, contributions }
}

function retention(parts: Part[], by: 'goal' | 'session', original: Side, cutoff: Cutoff) {
  const key = (p: Part) => by === 'goal' ? p.goal : p.event.session
  const units = new Set(parts.map(key))
  if (units.has(undefined)) return null
  let retained = 0
  const outcomes = { same: 0, balanced: 0, opposite: 0, insufficient: 0 }
  for (const id of units) {
    const reduced = calculate(parts.filter(p => key(p) !== id), cutoff)
    // Raw direction can survive a failed gate. Count report outcomes after all gates.
    if (reduced.direction === original) retained++
    const state = reduced.base.state
    if (state === 'INSUFFICIENT') outcomes.insufficient++
    else if (state === 'BALANCED') outcomes.balanced++
    else if (state === original) outcomes.same++
    else outcomes.opposite++
  }
  return { retained, total: units.size, lostEligibility: outcomes.insufficient, outcomes }
}

export function scoreAxis(axis: Axis, events: readonly BehaviorEvent[], cutoff: Cutoff = 55,
  broadAnswers: readonly number[] = []) {
  const parts = allocate(axis, events)
  const { base, contributions } = calculate(parts, cutoff)
  const { state } = base
  const directed = state === 'LEFT' || state === 'RIGHT'
  const pole = directed ? axis[state === 'LEFT' ? 0 : 1]! : '?'
  const sensitivity = directed ? {
    goal: retention(parts, 'goal', state, cutoff),
    session: retention(parts, 'session', state, cutoff)
  } : null
  const affected = new Set(broadAnswers)
  const broad = axis === 'DB' ? {
    detailed: new Set(parts.filter(p => affected.has(p.goal) && p.side === 'LEFT').map(p => p.goal)).size,
    brief: new Set(parts.filter(p => affected.has(p.goal) && p.side === 'RIGHT').map(p => p.goal)).size,
    comparison: calculate(parts.filter(p => !affected.has(p.goal)), cutoff).base
  } : null
  return { axis, ...base, pole, contributions, sensitivity, broad }
}

// A bounded, independent opportunity is checked in isolation in both
// directions. The counterfactual never enters the observed evidence.
export function gapEffect(axis: Axis, events: readonly BehaviorEvent[], goal: number) {
  const parts = allocate(axis, events)
  const observed = calculate(parts, 55)
  if (observed.base.failed.length || observed.direction === 'BALANCED') return null
  const scenarios = (['LEFT','RIGHT'] as const).map(side => {
    const { share, direction } = totals([...parts, { goal, weight: one, side }], 55)
    return { side, share, direction }
  })
  return { axis, goal, scenarios, sensitive: scenarios.some(s => s.direction !== observed.direction) }
}
