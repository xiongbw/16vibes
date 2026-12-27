import { resolveFacts, type Fact } from './resolve.js'

export const demos = ['complete', 'partial', 'sparse', 'balanced', 'gap'] as const
export type Demo = typeof demos[number]

// Semantic premises only. No expected code, totals or provider samples.
export function demo(name: Demo) {
  const facts: Fact[] = []
  const count = name === 'gap' ? 7 : name === 'sparse' ? 2 : 4
  for (let goal = 1; goal <= count; goal++) {
    const reverse = name === 'balanced' && goal > 2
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
      strategy: reverse || (name === 'partial' && goal > 2) ? 'trial' : 'compare' })
    add({ kind: 'authority', owner: reverse ? 'user' : 'assistant', viable: true, priorUse: 'before' })
    add({ kind: 'brief', detail: reverse ? 'self_contained' : 'voluntary', execution: 'before' })
    add({ kind: 'review', divisible: true, schedule: reverse ? 'final' : 'stages', handoff: 'before' })
  }
  // The eighth goal has a known question and an unverified respondent.
  // There is no observed direction for this opportunity.
  const opportunity = name === 'gap'
    ? { goal: 8, axis: 'SA' as const, reason: 'respondent' as const, ref: { file: 8, row: 8 } }
    : null
  return { ...resolveFacts(facts), opportunity }
}
