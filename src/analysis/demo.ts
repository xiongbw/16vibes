import { resolveFacts, type Fact } from './resolve.js'

export const demos = ['complete', 'partial', 'sparse', 'balanced', 'gap'] as const
export type Demo = typeof demos[number]

type Pattern = {
  strategy: 'compare' | 'trial'
  owner: 'assistant' | 'user'
  detail: 'voluntary' | 'self_contained'
  schedule: 'stages' | 'final'
}
const baseline: Pattern = { strategy: 'compare', owner: 'assistant', detail: 'voluntary', schedule: 'stages' }
const patterns: Pattern[] = []
for (const strategy of ['compare','trial'] as const)
  for (const owner of ['assistant','user'] as const)
    for (const detail of ['voluntary','self_contained'] as const)
      for (const schedule of ['stages','final'] as const)
        patterns.push({ strategy, owner, detail, schedule })

// Keep the five CLI fixtures stable. The first pattern is already covered by complete.
export type Sample = Demo | 'mixed' | Pattern
export const samples: readonly Sample[] = [...demos, 'mixed', ...patterns.slice(1)]

// Semantic premises only. No expected code, totals or provider samples.
export function demo(name: Sample) {
  const facts: Fact[] = []
  const pattern = typeof name === 'object' ? name : baseline
  const count = name === 'mixed' ? 6 : name === 'gap' ? 7 : name === 'sparse' ? 2 : 4
  for (let goal = 1; goal <= count; goal++) {
    // Vary the dissenting goals independently within the mixed sample.
    const reverse = (axis: number) => name === 'balanced' && goal > 2 ||
      name === 'mixed' && (goal === axis || (axis % 2 === 0 && goal === axis + 1))
    const add = (meaning: Fact['meaning']) => {
      const choice = facts.length + 1
      facts.push({ choice, ref: { file: goal, row: choice }, session: goal,
        independence: choice, scopes: [{ goal, scope: 1 }], origin: 'direct',
        clock: { day: goal <= 2 ? '2026-01-10' : '2026-01-11', basis: 'event' },
        grade: 'strong', meaning })
    }
    if (name === 'gap') {
      add({ kind: 'review', divisible: true, schedule: goal <= 4 ? 'stages' : 'final', handoff: 'before' })
      continue
    }
    add({ kind: 'opening', execution: 'before',
      strategy: reverse(1) || (name === 'partial' && goal > 2) ? 'trial' : pattern.strategy })
    add({ kind: 'authority', owner: reverse(2) ? 'user' : pattern.owner, viable: true, priorUse: 'before' })
    add({ kind: 'brief', detail: reverse(3) ? 'self_contained' : pattern.detail, execution: 'before' })
    add({ kind: 'review', divisible: true, schedule: reverse(4) ? 'final' : pattern.schedule, handoff: 'before' })
  }
  // The eighth goal has a known question and an unverified respondent.
  // There is no observed direction for this opportunity.
  const opportunity = name === 'gap'
    ? { goal: 8, axis: 'SA' as const, reason: 'respondent' as const, ref: { file: 8, row: 8 } }
    : null
  return { example: name, ...resolveFacts(facts), opportunity }
}
