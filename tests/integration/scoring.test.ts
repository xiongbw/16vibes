import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { axes, type Axis, type BehaviorEvent, type Direction } from '../../src/contracts/index.js'
import { score, profile } from '../../src/scoring/index.js'
import { scoreAxis, gapEffect } from '../../src/scoring/axis.js'
import { label } from '../../src/report/copy.js'
import { demo } from '../../src/analysis/demo.js'

function table(name: string) {
  return readFileSync('docs/algorithm/' + name + '.csv', 'utf8').trim().split(/\r?\n/).slice(1).map(s => s.split(','))
}
function sample(first: string, second: string, axis: Axis = 'PV') {
  const events: BehaviorEvent[] = []
  let goal = 0
  for (const [i, tokens] of [first, second].entries()) for (const token of tokens) {
    goal++
    if ('w-'.includes(token)) continue
    for (const side of token === 'X' ? 'LR' : token) {
      const choice = events.length + 1
      events.push({ choice, refs: [{ file: goal, row: choice }], session: goal, goals: [goal], independence: choice,
        direction: { axis, pole: axis[side.toUpperCase() === 'L' ? 0 : 1] } as Direction,
        grade: side === side.toUpperCase() ? 'strong' : 'medium',
        day: i ? '2026-01-11' : '2026-01-10', basis: 'event', attribution: 'direct', reasons: [] })
    }
  }
  return events
}

test('all 16 annotated axis cases, worked report and cutoff comparison', () => {
  const worked: BehaviorEvent[] = []
  const cases = table('axis-cases')
  const audit = [55,60].map(() => ({ eligible: 0, directed: 0, retained: 0, removals: 0 }))
  assert.equal(cases.length, 16)
  for (const [i, row] of cases.entries()) {
    const [name, a, b, left, right, state] = row
    const axis = axes[i - 12] ?? 'PV'
    const events = sample(a!, b!, axis)
    const r = scoreAxis(axis, events)
    for (const [index, result] of [r,scoreAxis(axis,events,60)].entries()) {
      const counts = audit[index]!
      if (result.state !== 'INSUFFICIENT') counts.eligible++
      if (result.sensitivity?.goal) {
        counts.directed++
        counts.retained += result.sensitivity.goal.retained
        counts.removals += result.sensitivity.goal.total
      }
    }
    assert.equal(r.state, state, name)
    assert.equal(Number(r.left.n) / Number(r.left.d), Number(left))
    assert.equal(Number(r.right.n) / Number(r.right.d), Number(right))
    if (i >= 12) worked.push(...events)
    if (name === 'sensitive') {
      assert.deepEqual(r.sensitivity?.goal, { retained: 4, total: 10, lostEligibility: 0,
        outcomes: { same: 4, balanced: 6, opposite: 0, insufficient: 0 } })
      assert.equal(scoreAxis(axis, events, 60).state, 'BALANCED')
    }
    if (name === 'rounding') assert.equal(String(r.share), '6/11')
    if (name === 'empty' || name === 'weak_only') assert.equal(r.share, null)
  }
  const result = score(worked)
  assert.deepEqual(audit, [
    { eligible: 11, directed: 8, retained: 56, removals: 82 },
    { eligible: 11, directed: 5, retained: 36, removals: 36 }
  ])
  assert.equal(result.code, 'PTDS')
  assert.deepEqual(result.results.map(r => String(r.share)), ['9/11', '2/11', '11/16', '2/3'])
  assert.deepEqual(result, score(worked.toReversed()))
})

test('16 annotated scoring inputs, single-axis neighbors and localized mappings', () => {
  const keys = new Map(table('clauses').map(row => [row[1], row[2]]))
  const codes = new Set<string>()
  const guide = readFileSync('docs/algorithm/profiles.md','utf8')
  for (const [expected, opening, storage, request, review] of table('profiles')) {
    const poles = [keys.get(opening), keys.get(storage), request === 'expanded' ? 'D' : 'B', keys.get(review)]
    const result = score(axes.flatMap((axis, i) => {
      assert.ok(poles[i] && axis.includes(poles[i]!))
      const day = poles[i] === axis[0] ? 'LL' : 'RR'
      return sample(day, day, axis)
    }))
    assert.equal(result.code, expected)
    assert.equal(result.kind, 'complete')
    assert.ok(guide.includes(label(result.code,'en') + ' ' + label(result.code,'zh-CN')))
    for (const r of result.results) {
      assert.equal(String(r.state === 'LEFT' ? r.share : r.opposite), '5/6')
      assert.deepEqual(r.sensitivity?.goal, { retained: 4, total: 4, lostEligibility: 4,
        outcomes: { same: 0, balanced: 0, opposite: 0, insufficient: 4 } })
    }
    codes.add(result.code)
  }
  assert.equal(codes.size,16)
  let edges = 0
  for (const a of codes) for (const b of codes) if (a < b && [...a].filter((p,i) => b[i] !== p).length === 1) edges++
  assert.equal(edges,32)
})

test('all 256 state patterns preserve groups and distinguish insufficient from balanced', () => {
  const counts = { complete: 0, partial: 0, exploratory: 0 }
  const codes = table('profiles').map(row => row[0]!)
  for (let i = 0; i < 256; i++) {
    const states = axes.map((_,n) => (i >> (2*n)) & 3)
    const letters = axes.map((a,n) => a[states[n]!] ?? '?')
    const result = profile(letters, states.map(n => n === 2))
    counts[result.kind]++
    const directed = states.filter(n => n < 2).length
    assert.equal(result.kind, directed === 4 ? 'complete' : directed === 3 ? 'partial' : 'exploratory')
    assert.equal(result.code, letters.join(''))
    assert.equal(result.group, states[0]! < 2 && states[1]! < 2 ? letters.slice(0, 2).join('') : null)
    const candidates = directed === 3 && states.includes(2)
      ? codes.filter(code => letters.every((letter, n) => letter === '?' || letter === code[n])) : []
    assert.deepEqual(result.neighbors.toSorted(), candidates.toSorted())
  }
  assert.deepEqual(counts, { complete: 16, partial: 64, exploratory: 176 })
})

test('eight independent report perturbations preserve the reason for each unknown', () => {
  const base = demo('complete').evidence.map(e => e.direction.axis === 'DB'
    ? { ...e, direction: { axis: 'DB', pole: 'B' } as const } : e)
  for (const [i, code] of ['?TBS', 'P?BS', 'PT?S', 'PTB?'].entries()) {
    const r = score(base.filter(e => e.direction.axis !== axes[i] || e.goals[0] !== 4))
    assert.equal(r.code, code)
    assert.equal(r.results[i]?.state, 'INSUFFICIENT')
    assert.deepEqual(r.neighbors, [])
  }
  const mixed = score(base.map(e => e.goals[0]! > 2 && e.direction.axis === 'PV'
    ? { ...e, direction: { axis: 'PV', pole: 'V' } as const } : e))
  assert.deepEqual(mixed.neighbors, ['PTBS','VTBS'])
  assert.equal(score(base.filter(e => ['PV','CT'].includes(e.direction.axis))).code,'PT??')
  assert.ok(score(base.filter(e => e.goals[0]! <= 2)).results.every(r => r.state === 'INSUFFICIENT'))
  assert.ok(score(demo('balanced').evidence).results.every(r => r.state === 'BALANCED'))
})

test('raw direction can survive without a single eligible same-direction session removal', () => {
  for (const [a,b] of [['L','R'],['R','L']] as const) {
    // Three sessions on separate dates: SS, SAAA, S and the mirror image.
    const events = sample(a.repeat(2), a + b.repeat(3) + a, 'SA')
    events.forEach((event,i) => {
      event.session = i < 2 ? 1 : i < 6 ? 2 : 3
      event.day = '2026-01-1' + event.session
    })
    const r = scoreAxis('SA',events)
    assert.equal(String(a === 'L' ? r.share : r.opposite),'5/9')
    assert.deepEqual(r.sensitivity?.session, { retained: 1, total: 3, lostEligibility: 1,
      outcomes: { same: 0, balanced: 1, opposite: 1, insufficient: 1 } })
    assert.deepEqual(r.sensitivity?.goal?.outcomes, { same: 3, balanced: 4, opposite: 0, insufficient: 0 })
  }
})

test('all 128 session partitions leave scores unchanged, missing provenance disables session checks', () => {
  const events = sample('LLLLLLLL', 'RRRR')
  for (let mask = 0; mask < 128; mask++) {
    let session = 1
    for (let i = 0; i < 8; i++) {
      if (i && mask & (1 << (i - 1))) session++
      events[i]!.session = session
    }
    const result = scoreAxis('PV', events)
    assert.equal(String(result.share), '9/14')
    for (const check of [result.sensitivity?.goal, result.sensitivity?.session]) {
      assert.ok(check)
      const { same, balanced, opposite, insufficient } = check.outcomes
      assert.equal(same + balanced + opposite + insufficient, check.total)
      assert.equal(insufficient, check.lostEligibility)
      assert.ok(same <= check.retained && check.retained <= same + insufficient)
    }
  }
  delete events[0]!.session
  assert.equal(scoreAxis('PV', events).sensitivity?.session, null)
})

test('shared allocation, caps, distinct witnesses and reassignment', () => {
  const e = sample('LL','LL')
  e[0]!.goals = [1,2,2]
  e[1]!.goals = [1]
  const r = scoreAxis('PV', e)
  assert.equal(String(r.weight), '7/2')
  assert.equal(r.independent,4)
  assert.equal(scoreAxis('PV', e.slice(0,1)).independent,1)
  assert.equal(String(scoreAxis('PV', e.slice(0,1)).weight), '1')
  const tied = sample('LL','LL')
  tied.forEach(x => { x.independence = 1 })
  assert.deepEqual(scoreAxis('PV', tied).failed, ['goals','support'])
  const dependent = sample('LLL','LRR')
  dependent.slice(0,4).forEach(x => { x.independence = 1 })
  assert.deepEqual(scoreAxis('PV', dependent).failed, ['support'])
  assert.throws(() => scoreAxis('PV',[e[0]!,e[0]!]), /unresolved_choice/)
  const shared = sample('LL','LL')
  shared[0]!.goals = [1,5]
  // Removing either half must lose eligibility even though four goals remain.
  assert.deepEqual(scoreAxis('PV',shared).sensitivity?.goal, { retained: 5, total: 5, lostEligibility: 5,
    outcomes: { same: 0, balanced: 0, opposite: 0, insufficient: 5 } })
})

test('mirrors at both cutoffs, separate broad follow-ups and bounded gaps', () => {
  for (const cutoff of [55,60] as const) for (let n = 4; n <= 16; n++) for (let i = 0; i <= n; i++) {
    const a = scoreAxis('PV',sample('L'.repeat(i),'R'.repeat(n-i)), cutoff)
    const b = scoreAxis('PV',sample('R'.repeat(i),'L'.repeat(n-i)), cutoff)
    assert.equal(String(a.share),String(b.opposite))
    assert.equal(a.state, b.state === 'LEFT' ? 'RIGHT' : b.state === 'RIGHT' ? 'LEFT' : b.state)
    assert.deepEqual(a.sensitivity,b.sensitivity)
  }
  for (const mirror of [true,false]) {
    const [x,y] = mirror ? ['R','L'] as const : ['L','R'] as const
    const e = sample(x.repeat(3), y.repeat(4), 'DB')
    for (const [removed, state] of [[[],y],[[4],'BALANCED'],[[1,4],y],[[1,2,4,5],'INSUFFICIENT'],
      [[1,2,3,4,5,6,7],'INSUFFICIENT']] as const) {
      const r = scoreAxis('DB', e,55,removed)
      assert.equal(r.pole, mirror ? 'D' : 'B')
      assert.equal(r.broad?.comparison.state, state === 'L' ? 'LEFT' : state === 'R' ? 'RIGHT' : state)
      if (removed.length === 7) assert.equal(r.broad?.comparison.share,null)
    }
    const singleDate = sample(x.repeat(3) + y.repeat(3), y, 'DB')
    const reduced = scoreAxis('DB',singleDate,55,[7]).broad!.comparison
    assert.equal(reduced.state,'INSUFFICIENT')
    assert.deepEqual(reduced.failed,['dates'])
    assert.equal(String(reduced.share),'1/2')
    const s = sample(x.repeat(4), y.repeat(3), 'SA')
    assert.equal(gapEffect('SA', s, 8)?.sensitive, true)
    assert.equal(String(mirror ? scoreAxis('SA',s).opposite : scoreAxis('SA',s).share), '5/9')
  }
})
