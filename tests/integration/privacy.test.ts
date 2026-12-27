import assert from 'node:assert/strict'
import test from 'node:test'
import { readdirSync, readFileSync, renameSync, symlinkSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { scan, scanCoverage } from '../../src/reader/index.js'
import { Token } from '../../src/reader/json.js'
import { event, fixture, header, legacy, lines, marker, ordinary, profiles, run, view } from '../fixtures/sessions.js'

test('no excluded message string decoded even before a late timestamp or withdrawal', t => {
  let decoded = 0
  const decode = Token.prototype.decode
  t.mock.method(Token.prototype,'decode',function(this: Token, bytes: Buffer) {
    if (bytes.subarray(this.start,this.end).includes(marker)) decoded++
    return decode.call(this,bytes)
  })
  const old = '2024-11-01T00:00:00Z'
  const rows = [
    header('legacy'),
    { type:'event_msg', payload:{ type:'user_message',message:marker }, ordinal:1, timestamp:old },
    { ...legacy(marker,2), timestamp: undefined },
    { timestamp:old, type:'event_msg', ordinal:3, payload:{ type:'user_message',message:marker } },
    event({ type:'task_started', turn_id:'a' },4),
    legacy(marker,5),event({ type:'task_complete', turn_id:'a' },6),
    { ...event({ type:'thread_rolled_back', num_turns:1 },7), timestamp:'2026-02-03T01:00:00Z' },
    legacy('safe',8),view(marker,9)
  ]
  const file = fixture(t,'legacy',lines(rows),marker + '.jsonl')
  const before = readFileSync(file.path)
  const text: string[] = []
  const batch = scan([file], { ...run, through:'2026-01-31' }, { text: (_,__,value) => text.push(value) })
  assert.equal(batch.status,'complete')
  assert.equal(batch.coverage.reasons.withdrawn,3)
  assert.equal(batch.coverage.reasons.outside_window,3)
  assert.deepEqual(text,['safe'])
  assert.deepEqual(scanCoverage([file], { ...run, through:'2026-01-31' }, {}),batch)
  assert.equal(decoded,0)
  assert.deepEqual(readFileSync(file.path),before)
  assert.deepEqual(readdirSync(dirname(file.path)),[marker + '.jsonl'])
  assert.ok(!JSON.stringify(batch).includes(marker))
})

test('synthetic path, key, identifier, text and thrown exception never reach diagnostics', t => {
  const data = lines([header('legacy'),{ ...legacy(marker), [marker]:marker },'{"' + marker + '":'])
  const file = fixture(t,'legacy',data,marker + '.jsonl')
  const archived = { ...file, path: file.path + '.zst' }
  const missing = { ...file, path: file.path + marker + '.jsonl' }
  const result = scan([missing,file,archived],run)
  assert.deepEqual(result.files.map(f => f.status),['rejected','verified','skipped'])
  assert.deepEqual(result.files[0]?.reasons,['unreadable'])
  const aborted = scan([file],run,{ text: () => { throw new Error(marker) } })
  assert.equal(aborted.status,'interrupted')
  assert.equal(aborted.reason,'incomplete_verification')
  assert.ok(!('evidence' in aborted))
  for (const token of [marker,dirname(file.path),'Error:', 'stack']) {
    assert.ok(!JSON.stringify([result,aborted]).includes(token))
  }
})

test('only the selected representation is considered, never fall back after failure', t => {
  const plain = fixture(t,'legacy',lines(ordinary('legacy')))
  const compressed = { ...plain, path: plain.path + '.zst' }
  assert.deepEqual(scan([compressed],run).files[0]?.reasons,['unsupported_compression'])
  const elsewhere = fixture(t,'legacy','other')
  assert.deepEqual(scan([elsewhere,compressed],run).files[1]?.reasons,['unsupported_compression'])
  for (const order of [[plain,compressed],[compressed,plain]]) {
    const batch = scan(order,run)
    assert.deepEqual(batch.files[order.indexOf(compressed)]?.reasons,['unused_sibling'])
    assert.equal(batch.coverage.rows.candidate,2)
  }
  renameSync(plain.path,compressed.path)
  const failed = scan([plain,compressed],run)
  assert.deepEqual(failed.files.map(f => f.reasons),[['unreadable'],['unused_sibling']])
  assert.equal(failed.coverage.rows.candidate,0)
})

test('explicit files only, no history, subagent, symlink or repeated path reads', t => {
  const data = lines(ordinary('legacy'))
  const main = fixture(t,'legacy',data)
  const history = fixture(t,'legacy',data,'history.jsonl')
  const subagent = fixture(t,'legacy',data,'agent-test.jsonl')
  const link = { ...main, path:join(dirname(main.path),'alias.jsonl') }
  symlinkSync(main.path,link.path)
  const result = scan([main,history,subagent,link,main],run)
  assert.deepEqual(result.files.map(f => f.reasons),[[],['out_of_scope'],['out_of_scope'],['out_of_scope'],['repeated_selection']])
  assert.equal(result.coverage.rows.candidate,2)
})

test('all profiles recover at the next newline after each resource gap', t => {
  for (const format of profiles) {
    const rows = ordinary(format)
    const data = lines([rows[0], 'x'.repeat(4097), '['.repeat(10) + ']'.repeat(10),
      JSON.stringify(Array(128).fill(0)),...rows.slice(1)])
    const result = scan([fixture(t,format,data)],{ ...run, limits: { lineBytes:4096, depth:9, values:128 } })
    assert.equal(result.coverage.rows.candidate,2)
    for (const reason of ['size_limit','depth_limit','structure_limit'] as const) {
      assert.equal(result.coverage.reasons[reason],1)
    }
  }
})
