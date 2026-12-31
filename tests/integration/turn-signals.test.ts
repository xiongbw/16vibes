import test from 'node:test'
import assert from 'node:assert/strict'
import { coverageReport } from '../../src/local/coverage.js'
import { render, transcriptReport } from '../../src/report/index.js'
import { block, event, fixture, header, id, legacy, lines, marker, page, run, thread } from '../fixtures/sessions.js'

function start(n: number, attribution: unknown, type = 'task_started') {
  return event({ type, turn_id: id(n), turn_attribution: attribution }, n)
}
const exec = { turn_id: id(1), turn_trigger: 'exec' }
for (const format of ['legacy', 'paginated'] as const) {
  test(format + ' counts start signals once without attributing steers or exposing metadata', t => {
    const input = (n: number) => format === 'legacy' ? legacy(marker, n) : page([block(marker)], n, 1)
    const rows = [header(format), start(1, { ...exec, initiating_agent_path: marker }), input(2), input(3),
      event({ type: 'task_complete', turn_id: id(1), turn_attribution: exec }, 4),
      start(5, { turn_id: id(5), turn_trigger: 'automation_heartbeat_scheduled', parent_turn_id: marker }, 'turn_started'),
      start(6, undefined), start(7, { turn_id: id(7), turn_trigger: null }),
      start(8, { turn_id: id(8), turn_trigger: marker }), start(9, exec),
      start(10, { turn_trigger: 'exec' }), start(11, { turn_id: id(11), turn_trigger: 1 }),
      start(12, { turn_id: id(12), turn_trigger: marker.repeat(50) })]
    const selection = [fixture(t, format, lines(rows, true))]
    const web = coverageReport({ selection, run }, () => {})
    const cli = transcriptReport(selection, run)
    assert(web.status === 'coverage' && cli.status === 'complete')
    assert.deepEqual(web.observations, cli.batch.observations)
    assert.equal(web.candidates, 2)
    assert.equal(web.rows.invalid, 0)
    assert.deepEqual(cli.evidence, [])
    assert.deepEqual(web.observations[0]!.starts, {
      exec: 1, heartbeat: 1, missing: 1, unset: 1, other: 1, conflict: 1, unreadable: 3, lineage: 2
    })
    assert.match(render(cli, 'en'), /Codex start records 9/)
    assert.match(render(cli, 'zh-CN'), /Codex 轮次开始记录 9/)
    for (const secret of [marker, id(1), thread]) assert(!JSON.stringify([web, cli]).includes(secret))
  })
  test(format + ' ignores withdrawn, undated and out-of-window start signals', t => {
    const selection = [fixture(t, format, lines([header(format), start(1, exec),
      format === 'legacy' ? legacy(marker, 2) : page([block(marker)], 2, 1),
      event({ type: 'task_complete', turn_id: id(1) }, 3),
      event({ type: 'thread_rolled_back', num_turns: 1 }, 4),
      { ...start(5, { ...exec, turn_id: id(5) }), timestamp: undefined },
      { ...start(6, { ...exec, turn_id: id(6) }), timestamp: '2026-01-11T00:00:00Z' }
    ], true))]
    const cli = transcriptReport(selection, { ...run, through: '2026-01-10' })
    assert(cli.status === 'complete')
    assert.equal(cli.batch.coverage.reasons.withdrawn, 3)
    assert.doesNotMatch(render(cli, 'en'), /Codex start records/)
  })
}

test('version recovery counts the retained prefix once and drops the superseded tail', t => {
  const prefix = [header('paginated'), start(1, exec), page([block(marker)], 2, 1),
    event({ type: 'task_complete', turn_id: id(1) }, 3)]
  const root = fixture(t, 'paginated', lines([...prefix, start(4, { ...exec, turn_id: id(4) })], true))
  const history_base = { thread_id: thread, end_ordinal_exclusive: 4,
    end_byte_offset: Buffer.byteLength(lines(prefix, true)) }
  const h = header('paginated')
  const next = fixture(t, 'paginated', lines([{ ...h, ordinal: 4, payload: { ...h.payload, history_base } },
    start(5, undefined)], true), 'rollout-2026-01-10T11-00-00-' + thread + '_' + id(8) + '.jsonl')
  for (const selection of [[root, next], [next, root]]) {
    const web = coverageReport({ selection, run }, () => {})
    assert(web.status === 'coverage')
    assert.equal(web.candidates, 1)
    assert.equal(web.observations.reduce((n, o) => n + o.starts.exec, 0), 1)
    assert.equal(web.observations.reduce((n, o) => n + o.starts.missing, 0), 1)
  }
})
