import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { scan, scanCoverage } from '../../src/reader/index.js'
import { at, block, event, fixture, header, id, legacy, lines, marker, page, project, run, thread } from '../fixtures/sessions.js'

const h = header('paginated')
const input = (n: number, turn = n) => page([block(marker)], n, turn)
const count = event({ type:'token_count', info:null, rate_limits:null })
const usage = { input_tokens:1, cached_input_tokens:0, cache_write_input_tokens:0,
  output_tokens:1, reasoning_output_tokens:0, total_tokens:2 }
const tally = { type:'token_usage_record', timestamp:at, payload:{ thread_id:thread, turn_id:id(2),
  session_id:thread, root_turn_id:id(2), response_id:id(30), usage, turn_token_usage:usage, thread_token_usage:usage } }
const tools = { type:'dynamic_tools_updated', timestamp:at, payload:{ thread_id:thread, tools:[] } }
const start = (turn: number) => event({ type:'task_started', turn_id:id(turn) })
const end = (turn: number) => event({ type:'task_complete', turn_id:id(turn) })
const undo = event({ type:'thread_rolled_back', num_turns:1 })

function inspect(t: TestContext, rows: object[]) {
  const data = lines(rows.map((r,ordinal) => ({ ...r,ordinal })),true)
  const files = [fixture(t,'paginated',data)]
  const batch = scanCoverage(files,run,{})
  assert.equal(batch.status,'complete')
  assert.deepEqual(batch,scan(files,run))
  assert.ok(!JSON.stringify(batch).includes(marker))
  return batch.coverage
}

test('Codex accounting and tool inventory do not erase a prior turn on rollback', t => {
  const before = [h,start(1),input(2,1),end(1),start(2),input(5,2)]
  for (const extra of [count,tally,tools]) {
    const c = inspect(t,[...before,extra,end(2),undo,input(9,3)])
    assert.equal(c.rows.candidate,2)
    assert.equal(c.rows.invalid + c.rows.unsupported,0)
    assert.equal(c.reasons.ambiguous_history,undefined)
    assert.equal(c.reasons.withdrawn,4)
    const after = inspect(t,[...before,end(2),extra,undo,input(9,3)])
    assert.equal(after.rows.candidate,2)
    assert.equal(after.reasons.withdrawn,3)
  }
  for (const extra of [{ ...tally,payload:{ ...tally.payload,thread_id:id(9) } },
    { ...tally,payload:{ ...tally.payload,turn_id:id(9) } }, { ...tools,payload:{} },
    { ...count,payload:{type:'unrecognized'} },{ ...tools,type:'future_record' }]) {
    const c = inspect(t,[...before,extra,end(2),undo,input(9,3)])
    assert.equal(c.rows.candidate,1)
    assert.ok(c.reasons.ambiguous_history)
  }
})

test('Codex accounting and tool inventory preserve a verified revert in either selection order', t => {
  const prefix = [h,input(1)]
  const base = { thread_id:thread, end_ordinal_exclusive:2, end_byte_offset:Buffer.byteLength(lines(prefix,true)) }
  const next = { ...h,ordinal:2,payload:{ ...h.payload,history_base:base } }
  const root = fixture(t,'paginated',lines([...prefix,input(2)],true))
  for (const extra of [count,tally,tools]) {
    const suffix = fixture(t,'paginated',lines([next,input(3,2),{ ...extra,ordinal:4 }],true),
      'rollout-2026-01-10T11-00-00-' + thread + '_' + id(8) + '.jsonl')
    for (const files of [[root,suffix],[suffix,root]]) {
      const seen: number[] = []
      const batch = scan(files,run,{text:ref => seen.push(ref.row)})
      assert.deepEqual(batch,scanCoverage(files,run,{}))
      assert.deepEqual(seen,[2,2])
      assert.equal(batch.coverage.rows.candidate,2)
      assert.equal(batch.coverage.reasons.withdrawn,1)
      assert.equal(batch.coverage.reasons.unresolved_version,undefined)
    }
  }
})

test('only studied legacy headers get a default and the old agent role alias excludes input', t => {
  const older = { ...h,payload:{ ...h.payload,history_mode:undefined,cli_version:'0.120.0' } }
  assert.equal(inspect(t,[older,legacy(marker)]).rows.candidate,1)
  for (const change of [{ cli_version:'0.120.1' },{ history_mode:'unknown' },{ cwd:undefined }]) {
    assert.equal(inspect(t,[{ ...older,payload:{ ...older.payload,...change } },legacy(marker)]).rows.candidate,0)
  }
  for (const change of [{ agent_role:'helper' },{ agent_type:'helper' },
    { agent_path:'/helper' },{ agent_nickname:'helper' }]) {
    const c = inspect(t,[{ ...h,payload:{ ...h.payload,...change } },input(1)])
    assert.equal(c.reasons.subagent,2)
    assert.equal(c.rows.candidate,0)
  }
})

test('Claude titles and tags are metadata, unknown entries remain unsupported', t => {
  const file = fixture(t,'claude-project',lines([project(1,marker),
    { type:'custom-title',sessionId:thread,customTitle:marker },{ type:'tag',sessionId:thread,tag:marker },
    { type:'future',sessionId:thread }]))
  const batch = scan([file],run)
  assert.deepEqual(batch,scanCoverage([file],run,{}))
  assert.deepEqual(batch.coverage.rows,{candidate:1,context:0,excluded:2,unsupported:1,invalid:0,duplicate:0})
  assert.ok(!JSON.stringify(batch).includes(marker))
})
