import assert from 'node:assert/strict'
import test from 'node:test'
import { scan } from '../../src/reader/index.js'
import { signal } from '../experiments/signals.js'
import { expressions } from '../expected/expressions.js'
import { block, fixture, header, legacy, lines, page, profiles, project, run } from '../fixtures/sessions.js'

for (const format of profiles) test(format + ' isolated expression audit, including abstentions', t => {
  const outputs: string[][] = []
  const ratio = (n: number, d: number) => d ? n/d : null
  for (const col of [1,2,3] as const) {
    const rows = expressions.map((row,i) => {
      const text = row[col]
      return format === 'claude-project' ? project(i+1,text) : format === 'legacy'
        ? legacy(text,i+1) : page([block(text)],i+1)
    })
    const actual: string[] = []
    const data = format === 'claude-project' ? rows : [header(format), ...rows]
    const batch = scan([fixture(t,format,lines(data))],run,{
      text: ({row},position,body) => {
        assert.equal(position,0)
        assert.equal(row,actual.length + (format === 'claude-project' ? 1 : 2))
        actual.push(signal(body))
      }
    })
    assert.equal(batch.status,'complete')
    assert.deepEqual(batch.evidence,[])
    assert.equal(actual.length,expressions.length)
    outputs.push(actual)
    const metrics = []
    for (const axis of ['PV','CT','DB','SA']) {
      const comparisons = [...axis].map(pole => {
        const expected = expressions.flatMap(([ref],i) => ref === pole ? [actual[i]] : [])
        const correct = expected.filter(p => p === pole).length
        const missed = expected.filter(p => p === '?').length
        const opposite = expected.filter(p => p !== pole && axis.includes(p!)).length
        const claims = actual.filter(p => p === pole).length
        assert.equal(correct + missed,expected.length)
        assert.equal(opposite,0)
        return { pole, n: expected.length, claims, correct, missed, opposite,
          recall: ratio(correct,expected.length), precision: ratio(correct,claims) }
      })
      const gap = Math.abs(comparisons[0]!.recall! - comparisons[1]!.recall!) * 100
      metrics.push({ axis, comparisons, gap })
    }
    const unsupported = expressions.filter(([p],i) => p === '?' && actual[i] !== '?').length
    assert.equal(unsupported,0)
    const unknown = actual.filter(p => p === '?').length
    t.diagnostic(JSON.stringify({ format, language: ['en','zh-CN','mixed'][col-1],
      metrics, unsupported, unknown, n: actual.length }))
    const observed = actual.join('')
    assert.equal(observed, 'PP?VV?CC?TT?DD?BB?' +
      ['SS?AA?', 'S??A??', '??????'][col-1] + '????????')
  }
  for (const [a,b] of [[0,1],[0,2],[1,2]] as const) {
    let same = 0, bothUnknown = 0, oneSided = 0, reversed = 0
    outputs[a]!.forEach((p,i) => {
      const q = outputs[b]![i]
      if (p === q) p === '?' ? bothUnknown++ : same++
      else if (p === '?' || q === '?') oneSided++
      else reversed++
    })
    t.diagnostic(JSON.stringify({ format, a, b, same, bothUnknown, oneSided, reversed }))
  }
})
