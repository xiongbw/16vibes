import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveFacts, type Fact } from '../../src/analysis/resolve.js'
import { scoreAxis } from '../../src/scoring/axis.js'
import { windowFor } from '../../src/reader/calendar.js'

function fact(n: number, meaning: Fact['meaning'], changes: Partial<Fact> = {}): Fact {
  return { choice: n, independence: n, ref: { file: 1, row: n }, session: 1,
    scopes: [{ goal: 1, scope: 1 }], origin: 'direct', clock: { basis: 'event', day: '2026-01-10' },
    grade: 'strong', meaning, ...changes }
}
const nextDay = { basis: 'write', day: '2026-01-11' } as const
const opening = { kind: 'opening', execution: 'before', strategy: 'compare' } as const
const delegation = { kind: 'authority', owner: 'assistant', viable: true, priorUse: 'before' } as const
const brief = { kind: 'brief', detail: 'self_contained', execution: 'before' } as const
const stages = { kind: 'review', divisible: true, schedule: 'stages', handoff: 'before' } as const
const poles = (facts: Fact[]) => resolveFacts(facts).evidence.map(e => e.direction.pole).join('')

test('exclude unresolved origin, clocks, weak cues, selection gaps and unavailable alternatives', () => {
  const selection = { question: true, mapping: true, respondent: true }
  const result = resolveFacts([
    fact(1, opening, { origin: 'unresolved', clock: { basis: 'candidate', day: nextDay.day } }),
    fact(2, stages, { origin: 'machine' }), fact(3, stages, { clock: { basis: 'copy', day: nextDay.day } }),
    fact(4, delegation, { selection: { question: false, mapping: false, respondent: false } }),
    fact(5, { ...delegation, viable: false }), fact(6, { ...stages, divisible: false }),
    fact(7, opening, { grade: 'weak' }), fact(8, opening, { grade: 'invalid' }),
    fact(9, stages, { selection, clock: nextDay })
  ])
  assert.deepEqual(result.gaps.map(g => g.reason), ['unknown_origin','date_unresolved','automation',
    'date_unresolved','question','mapping','respondent','no_alternatives','no_stages','weak','invalid'])
  assert.equal(result.evidence.length,1)
  assert.equal(result.evidence[0]?.basis,'write')
  for (const key of Object.keys(selection)) {
    assert.equal(poles([fact(1, stages, { selection: { ...selection, [key]: false } })]), '')
  }
})

test('order changes only the affected opening or earlier choice', () => {
  for (const timing of ['before','after','unknown'] as const) {
    const facts = [fact(1, opening), fact(2, { ...opening, strategy: 'trial', execution: timing }), fact(3, delegation)]
    assert.equal(poles(facts), timing === 'before' ? 'VT' : timing === 'after' ? 'PT' : 'T')
    const changed = [fact(1,delegation), fact(2,{ ...delegation, owner: 'user', priorUse: timing })]
    assert.equal(poles(changed), timing === 'after' ? 'TC' : 'C')
    assert.equal(resolveFacts(changed).gaps.some(g => g.reason === 'prior_use'), timing === 'unknown')
    assert.equal(poles([fact(1,brief), fact(2,{ ...brief, detail: 'voluntary', execution: timing })]),
      timing === 'before' ? 'D' : timing === 'after' ? 'B' : '')
    const review = [fact(1,stages), fact(2,{ ...stages, schedule: 'final', handoff: timing })]
    assert.equal(poles(review), timing === 'after' ? 'SA' : 'A')
  }
  assert.equal(poles([fact(1,brief),fact(2,{ ...brief, detail: 'elicited' })]),'B')
  assert.equal(poles([fact(1,brief),fact(2,{ ...brief, detail: 'missing' }), fact(3,delegation)]),'T')
})

test('last effective schedule per interval then merged reaffirmations, mirrored', () => {
  for (const mirror of [false,true]) for (const [trace,expected] of [
    ['S/AS','S'], ['S/AS/A','SA'], ['S/S/S/A','SA'], ['S/A/S','SAS']
  ] as const) {
    const facts: Fact[] = []
    for (const [i, interval] of trace.split('/').entries()) {
      for (const [j, letter] of [...interval].entries()) {
        facts.push(fact(facts.length+1,{ ...stages, schedule: (letter === 'S') !== mirror ? 'stages' : 'final',
          handoff: i && !j ? 'after' : 'before' }, i ? { clock: nextDay } : {}))
      }
    }
    assert.equal(poles(facts), mirror ? [...expected].map(p => p === 'S' ? 'A' : 'S').join('') : expected)
    const r = scoreAxis('SA', resolveFacts(facts).evidence)
    assert.equal(String(r.weight), '1')
    if (expected === 'S') assert.deepEqual(r.dates,['2026-01-10'])
    if (expected === 'SAS') assert.equal(String(mirror ? r.right : r.left),'2/3')
  }
})

test('local exceptions preserve one remaining delegation and one shared schedule', () => {
  for (const count of [1,2,20]) {
    const scopes = Array.from({ length: count + 1 }, (_,i) => ({ goal: 1, scope: i+1 }))
    const r = resolveFacts([fact(1,delegation,{ scopes }), fact(2,{ ...delegation, owner: 'user' }),
      fact(3,stages,{ scopes }), fact(4,{ ...stages, schedule: 'final' })])
    assert.equal(r.evidence.length,4)
    for (const a of ['CT','SA'] as const) assert.equal(String(scoreAxis(a,r.evidence).left),'1/2')
  }
})

test('one choice across views and goals, strongest grade once, no new date or independent support', () => {
  const scopes = [{ goal: 1,scope: 1 }, { goal: 2,scope: 1 }]
  const first = fact(1,delegation,{ scopes, grade: 'medium' })
  const second = fact(1,delegation,{ scopes, ref: { file: 2,row: 1 }, session: 2 })
  const { evidence } = resolveFacts([first,second])
  assert.equal(evidence.length,1)
  assert.deepEqual(evidence[0]?.goals,[1,2])
  assert.equal(evidence[0]?.session,undefined)
  assert.equal(evidence[0]?.refs.length,2)
  assert.equal(String(scoreAxis('CT',evidence).weight),'1')
  assert.equal(scoreAxis('CT',evidence).independent,1)
  for (const pair of [[first,second],[second,first]]) {
    const conflict = resolveFacts([...pair, fact(1,{ ...delegation, owner: 'user' })])
    assert.equal(conflict.evidence.length,0)
  }
  const merged = resolveFacts([fact(1,stages,{ grade: 'medium' }),
    fact(2,{ ...stages, handoff: 'after' },{ clock: nextDay })]).evidence
  assert.equal(merged[0]?.grade,'strong')
  assert.equal(merged[0]?.day,'2026-01-10')
  assert.equal(merged[0]?.basis,'event')
  assert.equal(poles([fact(1,delegation), fact(1,delegation,{ origin: 'unresolved' })]),'')
  assert.equal(poles([fact(1,brief,{ clock: { basis: 'event',day: '2026-02-30' } })]),'')
  const repeated = resolveFacts([fact(1,stages),fact(2,stages,{ clock: nextDay })])
  assert.equal(repeated.evidence[0]?.day,'2026-01-10')
  const group = resolveFacts([fact(1,delegation,{ uncertainGroup: true }),
    fact(2,{ ...delegation, owner: 'user' },{ uncertainGroup: true, scopes: [{ goal: 1, scope: 2 }] })])
  assert.equal(String(scoreAxis('CT',group.evidence).weight),'1')
  assert.equal(group.gaps.length,2)
})

test('an undated replacement cannot restore a superseded choice or upgrade a grade', () => {
  const undated = { clock: { basis: 'unknown' } } as const
  for (const timing of ['before','unknown','after'] as const) {
    const result = resolveFacts([
      fact(1,opening),fact(2,{ ...opening, strategy: 'trial', execution: timing },undated),
      fact(3,delegation),fact(4,{ ...delegation, owner: 'user', priorUse: timing },undated),
      fact(5,brief),fact(6,{ ...brief, detail: 'voluntary', execution: timing },undated),
      fact(7,stages),fact(8,{ ...stages, schedule: 'final', handoff: timing },undated)
    ])
    assert.equal(result.evidence.map(e => e.direction.pole).join(''),timing === 'after' ? 'PTBS' : '')
    assert.equal(result.gaps.filter(g => g.reason === 'date_unresolved').length,4)
  }
  assert.equal(poles([fact(1,stages),fact(2,{ ...stages,schedule: 'final' },
    { clock: { basis: 'copy',day: nextDay.day } })]),'S')
  assert.equal(poles([fact(1,stages),fact(1,stages,{ clock: { basis: 'copy',day: nextDay.day } })]),'S')
  const retained = resolveFacts([fact(1,stages,{ grade: 'medium' }),fact(2,stages,undated)])
  assert.equal(retained.evidence[0]?.grade,'medium')
  assert.equal(retained.evidence[0]?.refs.length,1)
})

test('disputed detail blocks only the dependent brief, and prompted selections cannot volunteer detail', () => {
  const addition = { ...brief, detail: 'voluntary' } as const
  const base = [fact(1,brief),fact(2,delegation)]
  assert.equal(poles([...base,fact(3,addition,{ origin: 'unresolved' })]),'T')
  assert.equal(poles([...base,fact(3,addition,{ origin: 'machine' })]),'BT')
  assert.equal(poles([...base,fact(3,addition)]),'DT')
  const selection = { question: true, mapping: true, respondent: true }
  assert.equal(poles([...base,fact(3,addition,{ selection }),fact(4,stages,{ selection })]),'BTS')
  const separate = fact(4,brief,{ scopes: [{ goal: 2,scope: 1 }] })
  const r = resolveFacts([...base,fact(3,addition,{ origin: 'unresolved' }),separate])
  assert.deepEqual(r.evidence.map(e => e.choice),[2,4])
  assert.deepEqual(r.gaps,[{ choice: 3,reason: 'unknown_origin' },{ choice: 1,reason: 'missing' }])
})

test('one calendar for all sources, original clocks only, including all-history mode', () => {
  const asOf = Date.parse('2026-02-01T00:00:00Z')
  for (const from of ['all','2026-01-10']) for (const zone of ['UTC','Asia/Shanghai']) {
    const { inside } = windowFor({ zone, asOf, from })
    const facts = [1,2,3,4].map(n => {
      const instant = Date.parse(n < 3 ? '2026-01-10T23:50Z' : '2026-01-11T00:10Z')
      const f = fact(n,opening,{ scopes: [{ goal: n, scope: 1 }], ref: { file: n,row: 1 },
        clock: { basis: n === 4 ? 'write' : 'event',instant } })
      assert.ok(inside(f.clock))
      return f
    })
    const full = scoreAxis('PV',resolveFacts(facts).evidence)
    assert.equal(full.state,zone === 'UTC' ? 'LEFT' : 'INSUFFICIENT')
    assert.equal(full.dates.length,zone === 'UTC' ? 2 : 1)
    for (const basis of ['unknown','candidate','copy'] as const) {
      facts[3]!.clock = { basis,day: '2026-01-11' }
      const { evidence,gaps } = resolveFacts(facts)
      assert.deepEqual(gaps,[{ choice: 4,reason: 'date_unresolved' }])
      const sparse = scoreAxis('PV',evidence)
      assert.equal(String(sparse.weight),'3')
      assert.equal(sparse.state,'INSUFFICIENT')
    }
  }
})
