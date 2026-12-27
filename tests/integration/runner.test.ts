import test from 'node:test'
import assert from 'node:assert/strict'
import { AnalysisRunner } from '../../src/local/runner.js'
import type { Progress } from '../../src/local/coverage.js'
import { transcriptReport } from '../../src/report/index.js'
import { fixture, id, lines, marker, ordinary, profiles, run, thread } from '../fixtures/sessions.js'

test('worker stages reflect checks and verification without transmitting private input or a profile', async t => {
  const selection = profiles.map(p => fixture(t, p, lines([...ordinary(p), '{'])
    .replaceAll(thread, p === 'paginated' ? id(80) : thread), marker + '.jsonl'))
  const progress: Progress[] = []
  const result = await new AnalysisRunner().start({ selection, run }, new AbortController().signal,
    p => progress.push(p))
  assert.deepEqual(progress, [
    ...[1, 2, 3].map(file => ({ stage: 'checking', file, total: 3 })),
    ...[1, 2, 3].flatMap(file => [{ stage: 'verifying', file, total: 3 },
      { stage: 'resolving' }, { stage: 'evaluating' }]),
    { stage: 'reporting' }
  ])
  assert.equal(result.status, 'coverage')
  const cli = transcriptReport(selection, run)
  assert.equal(cli.status, 'complete')
  assert.deepEqual(result.observations, cli.batch.observations)
  assert.deepEqual(result.window, cli.window)
  assert.equal(result.candidates, 6)
  assert.deepEqual(result.days, ['2026-01-10'])
  assert.equal(result.issues.unparsed_tail, 3)
  assert.equal(result.attribution, 'unverified')
  assert.ok(!('score' in result) && !('evidence' in result))
  const output = JSON.stringify({ progress, result })
  for (const token of [marker, thread, id(80), '/synthetic', '先比较布局', ...selection.map(s => s.path)]) {
    assert.ok(!output.includes(token))
  }
})

test('abort suppresses queued progress and results through worker exit, then allows a fresh run', async t => {
  const job = { selection: [fixture(t, 'legacy', lines(ordinary('legacy')))], run }
  const runner = new AnalysisRunner()
  for (const stage of ['checking', 'verifying', 'resolving', 'evaluating', 'reporting']) {
    const controller = new AbortController()
    const seen: string[] = []
    const pending = runner.start(job, controller.signal, p => {
      seen.push(p.stage)
      if (p.stage === stage) controller.abort()
    })
    assert.deepEqual(await runner.start(job, new AbortController().signal, () => {}), { status: 'busy' })
    assert.deepEqual(await pending, { status: 'cancelled' })
    assert.equal(seen.at(-1), stage)
    assert.deepEqual(await runner.start(job, controller.signal, () => assert.fail()), { status: 'cancelled' })
  }
  const finished = await runner.start(job, new AbortController().signal, () => {})
  assert.equal(finished.status, 'coverage')
  assert.equal(finished.candidates, 2)
})

test('failed, skipped and interrupted jobs withhold provisional observations', async t => {
  const runner = new AnalysisRunner()
  const selection = [fixture(t, 'legacy', lines(ordinary('legacy')), marker + '.jsonl')]
  const skipped = fixture(t, 'legacy', lines(ordinary('legacy')), 'history.jsonl')
  const progress: Progress[] = []
  const start = (job: Parameters<AnalysisRunner['start']>[0]) =>
    runner.start(job, new AbortController().signal, p => progress.push(p))
  assert.deepEqual(await start({ selection, run: { ...run, zone: marker } }), { status: 'failed' })
  assert.equal(progress.length, 0)
  const omitted = await start({ selection: [skipped], run })
  assert.equal(omitted.status, 'unavailable')
  assert.deepEqual(progress, [{ stage: 'checking', file: 1, total: 1 }])
  assert.deepEqual(await start({ selection, run: { ...run, limits: { units: 1 } } }), {
    status: 'interrupted', reason: 'run_limit', limit: 'units', action: 'narrow_selection', selected: 1, attempted: 1
  })
  assert.deepEqual(await start({ selection, run: { ...run, limits: { readBytes: 1 } } }), {
    status: 'interrupted', reason: 'run_limit', limit: 'readBytes', action: 'narrow_selection', selected: 1, attempted: 1
  })
  assert.ok(progress.every(p => p.stage === 'checking'))
  assert.ok(!JSON.stringify({ progress, omitted }).includes(marker))
  const failed = await runner.start({ selection, run }, new AbortController().signal, () => { throw Error(marker) })
  assert.deepEqual(failed, { status: 'failed' })
})
