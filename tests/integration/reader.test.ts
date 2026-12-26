import test from 'node:test'
import assert from 'node:assert/strict'
import { appendFileSync, renameSync, truncateSync, writeFileSync } from 'node:fs'
import { fixture, lines, run } from '../fixtures/sessions.js'
import { Budget, Extent, defaults } from '../../src/reader/extent.js'
import { parse, Gap } from '../../src/reader/json.js'
import { calendar } from '../../src/reader/calendar.js'
import type { Clock } from '../../src/contracts/index.js'

test('syntax, escaped duplicate keys, structure and depth boundaries', () => {
  const read = (s: string) => parse(Buffer.from(s), { ...defaults, values: 5, depth: 3 })
  for (const s of ['{}', '[[[]]]', '[[0]]', '[1,2,3,4]', '[true,false,null,-1.2e-3]',
    '{"__proto__":1}', '[{"a":1},{"a":2}]', JSON.stringify(' ] " \\ } [ , ')]) read(s)
  for (const s of ['01', 'true false', '1.', '1e', 'NaN', '{"a":1,}', '[1,]', '"\t"', '["', String.raw`"\u00x0"`]) {
    assert.throws(() => read(s), new Gap('invalid_json'))
  }
  for (const s of ['{"a":1,"a":1}', String.raw`{"k":{"a":1,"\u0061":2}}`]) {
    assert.throws(() => read(s), new Gap('duplicate_key'))
  }
  assert.throws(() => read('[[[[]]]]'), new Gap('depth_limit'))
  assert.throws(() => read('[1,2,3,4,5]'), new Gap('structure_limit'))
})

test('bounded framing drains complete overlong lines and fixes the extent', t => {
  const { path } = fixture(t, 'legacy', lines(['12','123','1234','x'.repeat(150000),'{}']))
  const reader = new Extent(path, new Budget({ lineBytes: 3 }))
  const rows: unknown[] = []
  reader.scan((bytes, offset, tail) => rows.push([bytes?.length, offset, tail]))
  assert.deepEqual(rows, [[2,0,false],[3,3,false],[undefined,7,false],[undefined,12,false],[2,150013,true]])
  appendFileSync(path, 'more')
  assert.equal(reader.scan(), true)
})

test('changed files fail identity or original range verification', t => {
  for (const change of [
    (p: string) => truncateSync(p, 1),
    (p: string) => writeFileSync(p, '[]more'),
    (p: string) => { renameSync(p, p + '.old'); writeFileSync(p, '{}') }
  ]) {
    const { path } = fixture(t, 'legacy', '{}')
    const reader = new Extent(path, new Budget())
    reader.scan(() => {})
    change(path)
    assert.throws(() => reader.scan(), new Gap('file_changed'))
  }
})

test('one local calendar across both New York clock changes', () => {
  for (const [end, first] of [['04-01T21:30Z', '01-02T05:00Z'], ['12-01T22:30Z', '09-03T04:00Z']] as const) {
    const asOf = Date.parse('2026-' + end)
    const start = Date.parse('2026-' + first)
    const inside = calendar({ ...run, asOf, zone: 'America/New_York' })
    const check = (instant: number, basis: Clock['basis'] = 'event') => inside({ basis, instant })
    assert.ok(check(start) && check(asOf))
    assert.ok(!check(start - 1) && !check(asOf + 1) && !check(start, 'copy'))
  }
})
