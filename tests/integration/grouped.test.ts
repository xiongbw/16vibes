import assert from 'node:assert/strict'
import test from 'node:test'
import { writeFileSync } from 'node:fs'
import { analyze } from '../../src/analysis/index.js'
import type { Observation, Selection } from '../../src/contracts/index.js'
import { scan, scanCoverage } from '../../src/reader/index.js'
import { Budget, Stop } from '../../src/reader/extent.js'
import { coverageLimits, defaults, maxSelectionBytes } from '../../src/reader/limits.js'
import { event, fixture, header, id, legacy, lines, marker, ordinary, project, run, thread } from '../fixtures/sessions.js'

test('grouped and ordered readers agree across interleaved copies, rollbacks, late headers and date cuts', t => {
  const start = event({type:'task_started',turn_id:'t'})
  const end = event({type:'task_complete',turn_id:'t'},3)
  const undo = { ...event({type:'thread_rolled_back',num_turns:1},4), timestamp:'2026-02-20T12:00:00Z' }
  const prefix = [header('legacy'),start,legacy(marker,2),end]
  const late = ['{',project(1,marker),project(2,'ok')]
  const snapshot = (fn: typeof scanCoverage, selection: Selection[]) => {
    const observations: Observation[] = []
    const result = fn(selection, { ...run, from:'2026-01-09', through:'2026-01-11' },
      {observation: o => observations.push(o)})
    assert.equal(result.status,'complete')
    observations.sort((a,b) => a.file - b.file || a.row - b.row)
    return {result,observations}
  }
  for (const variant of [prefix,[...prefix,undo]]) {
    const files = [
      fixture(t,'legacy',lines([...prefix,undo])),
      fixture(t,'claude-project',lines(late)),
      fixture(t,'paginated',lines(ordinary('paginated')).replaceAll(thread,id(80))),
      fixture(t,'legacy',lines(variant)),
      fixture(t,'claude-project',lines(late)),
      fixture(t,'legacy',lines(['bad',...ordinary('legacy')]))
    ]
    for (const order of [files,files.toReversed()]) {
      const actual = snapshot(scanCoverage,order)
      assert.deepEqual(actual,snapshot(scan,order))
      assert.ok(actual.result.coverage.reasons.withdrawn)
      assert.ok(actual.result.coverage.rows.duplicate)
      assert.ok(!JSON.stringify(actual).includes(marker))
    }
  }
})

test('a same-size rewrite between inventory and verification cannot replace the digest or group', t => {
  const data = lines(ordinary('legacy'))
  const file = fixture(t,'legacy',data)
  const result = scanCoverage([file],run,{
    beforeVerify: () => writeFileSync(file.path,data.replaceAll(thread,id(90))),
    observation: () => assert.fail()
  })
  assert.equal(result.status,'complete')
  assert.deepEqual(result.files[0]!.reasons,['file_changed'])
  assert.equal(result.coverage.rows.candidate,0)
})

test('group release never replenishes cumulative work or reads, even on a late interruption', t => {
  assert.equal(maxSelectionBytes,1024 ** 3)
  assert.equal(coverageLimits.readBytes,2 * maxSelectionBytes)
  assert.equal(coverageLimits.units,1_000_000)
  assert.equal(defaults.units,100_000)
  const b = new Budget({},true)
  b.charge(100_000)
  assert.throws(() => b.charge(1),new Stop('units'))
  const combined = new Budget({},true)
  for (let i=0;i<10;i++) {
    combined.charge(100_000)
    combined.releaseGroup()
  }
  assert.throws(() => combined.charge(1),new Stop('units'))
  const data = lines([header('legacy'),legacy('text')])
  const files = [1,2].map(i => fixture(t,'legacy',data.replaceAll(thread,id(i))))
  for (const limits of [{ units:5 }, {readBytes:4*Buffer.byteLength(data)-1}]) {
    const result = analyze(files,{...run,limits})
    assert.equal(result.status,'interrupted')
    assert.equal(result.limit,Object.keys(limits)[0])
    assert.equal(result.files[0]!.status,'verified')
    assert.equal(result.coverage.rows.candidate,0)
    assert.ok(!('observations' in result || 'evidence' in result))
  }
})

test('date filters change eligible rows without dropping a cross-day file or skipping span reads',t => {
  const input = { ...legacy('abc'), payload: {type:'user_message',message:'abc',
    text_elements:[{byte_range:{start:0,end:2}}]} }
  const data = lines([header('legacy'),input,{ ...legacy('later',2),timestamp:'2026-02-28T00:00:00Z' }])
  const files = [fixture(t,'legacy',data)]
  const limits = {readBytes:2*Buffer.byteLength(data)}
  const recent = analyze(files,{...run,from:'2026-02-26',limits})
  assert.equal(recent.status,'complete')
  assert.equal(recent.coverage.rows.candidate,1)
  assert.equal(analyze(files,run).coverage.rows.candidate,2)
  const interrupted = analyze(files,{...run,limits})
  assert.equal(interrupted.status,'interrupted')
  assert.equal(interrupted.limit,'readBytes')
})

test('dense files share one retained limit only when they belong to the same history', t => {
  const data = lines([header('legacy'), event({type:'user_message',message:marker,images:Array(50000).fill(null)})])
  const first = fixture(t,'legacy',data)
  const independent = fixture(t,'legacy',data.replaceAll(thread,id(33)))
  const copy = fixture(t,'legacy',data)
  const separate = analyze([first,independent],run)
  assert.equal(separate.status,'complete')
  assert.equal(separate.coverage.rows.candidate,2)
  const grouped = analyze([independent,first,copy],run)
  assert.equal(grouped.status,'interrupted')
  assert.equal(grouped.limit,'units')
  assert.equal(grouped.coverage.rows.candidate,0)
  assert.ok(!('observations' in grouped))
})
