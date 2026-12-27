import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { appendFileSync, writeFileSync } from 'node:fs'
import type { Observation, Run } from '../../src/contracts/index.js'
import { scan } from '../../src/reader/index.js'
import { block, event, fixture, header, id, legacy, lines, marker, ordinary, page, profiles,
  project, run, thread, view, type Format } from '../fixtures/sessions.js'
import { counts, ordinaryExpected } from '../expected/sessions.js'

function inspect(t: TestContext, format: Format, rows: unknown[], options: Run = run) {
  const observations: Observation[] = []
  const text: string[] = []
  const batch = scan([fixture(t, format, lines(rows))], options, {
    observation: o => observations.push(o), text: (_, __, body) => text.push(body)
  })
  assert.equal(batch.status, 'complete')
  assert.equal(batch.files[0]?.status, 'verified')
  assert.equal(observations.length, rows.length)
  return { observations, text, batch }
}

for (const format of profiles) {
  test(format + ' exact ordered observations, coverage and repeatability', t => {
    const a = inspect(t, format, ordinary(format))
    assert.deepEqual(a, inspect(t, format, ordinary(format)))
    const { observations, text, batch } = a
    assert.deepEqual(observations.map(o => [o.disposition, o.fragments.map(f => f.kind), o.clock.basis,
      o.reasons, o.links.map(l => l.kind + ':' + (l.target?.row ?? '?'))]), ordinaryExpected[format])
    for (const [i, o] of observations.entries()) {
      assert.equal(o.file, 1)
      assert.equal(o.profile, format)
      assert.equal(o.row, i + 1)
      assert.equal(o.clock.day, '2026-01-10')
      assert.equal(o.clock.instant, o.clock.basis === 'event' ? 1768042799500 : 1768042800000)
      for (const [j,f] of o.fragments.entries()) assert.equal(f.position, j)
    }
    assert.deepEqual(batch.coverage, { ...counts[format],
      rows: { candidate: 2, context: 2, duplicate: 0, excluded: 0, invalid: 0, unsupported: 0 } })
    assert.deepEqual(batch.files[0]?.coverage, batch.coverage)
    assert.deepEqual(text, format === 'claude-project'
      ? ['先比较布局。' + marker, 'Here are the layouts.', '采用第一版。']
      : ['先比较布局。' + marker, '先比较布局。' + marker])
    for (const token of [marker, thread, id(1), '采用第一版', '/synthetic', 'read1']) {
      assert.ok(!JSON.stringify([batch, observations]).includes(token))
    }
  })

  test(format + ' tail, bad bytes, repeated keys and independent recovery', t => {
    const rows = ordinary(format)
    const bytes = Buffer.concat([Buffer.from(lines([rows[0], '{"x":1,"x":1}', '{'], true)),
      Buffer.from([0xe4,10]), Buffer.from(lines(rows.slice(1), true)), Buffer.from([0xe4])])
    const file = fixture(t, format, bytes)
    const batch = scan([file], run)
    assert.equal(batch.coverage.rows.invalid, 4)
    for (const k of ['duplicate_key','invalid_json','invalid_utf8','unparsed_tail'] as const) {
      assert.equal(batch.coverage.reasons[k], 1)
    }
    assert.equal(batch.coverage.rows.candidate, 2)
  })

  test(format + ' file verification, isolation, diagnostics only on interruption', t => {
    const data = lines(ordinary(format))
    const a = fixture(t, format, data)
    const b = fixture(t, format, data)
    const batch = scan([a,b], run, { beforeVerify: n => {
      if (n === 1) writeFileSync(a.path, '!' + data)
      else appendFileSync(b.path, '\n{')
    } })
    assert.deepEqual(batch.files.map(f => f.verification), ['failed','appended'])
    assert.equal(batch.files[0]?.coverage.rows.candidate, 2)
    assert.equal(batch.coverage.rows.candidate, 2)
    assert.deepEqual(batch.files[0]?.reasons, ['file_changed'])
    const size = Buffer.byteLength(data)
    for (const selection of [[a,b],[b,a]]) {
      for (const limits of [{ readBytes: size - 1 }, { readBytes: size + 3 }, { units: 2 }, { files: 1 }]) {
        const result = scan(selection, { ...run, limits })
        assert.equal(result.status, 'interrupted')
        assert.equal(result.reason, 'run_limit')
        assert.equal(result.limit, Object.keys(limits)[0])
        assert.equal(result.action, 'narrow_selection')
        assert.ok(!('evidence' in result))
        assert.equal(result.coverage.rows.candidate, 0)
        assert.ok(!JSON.stringify(result).includes(marker))
      }
    }
  })
}

test('Claude mixed authorship, parallel links, missing parent, summary, copy and meta', t => {
  const call = (name: string) => [{ type: 'tool_use', id: name, name: 'Read', input: {} }]
  const result = (name: string) => ({ type: 'tool_result', tool_use_id: name, content: marker })
  const { observations: o, text } = inspect(t, 'claude-project', [
    project(1, 'one'), project(2, call('a'), 'assistant'), project(3, call('b'), 'assistant', 1),
    project(4, [result('b')]), project(5, [result('a'), block('two')], 'user', 2),
    { ...project(6, marker), isCompactSummary: true }, { ...project(7, marker), isMeta: true },
    { ...project(8, marker), forkedFrom: { sessionId: id(10), messageUuid: id(9) } },
    { ...project(9, marker), isSidechain: true }, project(10, 'three', 'user', 42)
  ])
  assert.deepEqual(o[4]?.fragments.map(f => [f.kind,f.origin]), [['result','machine'],['text','unresolved']])
  assert.deepEqual([o[3]?.links[1]?.target?.row, o[4]?.links[1]?.target?.row], [3,2])
  assert.equal(o[7]?.clock.basis, 'copy')
  for (const [i,k] of ['mixed_origin','summary','generated','inherited','subagent','missing_parent'].entries()) {
    assert.ok(o[i+4]?.reasons.some(r => r === k))
  }
  assert.deepEqual(text, ['one','two','three'])
})

test('cycles and competing continuations do not select the last physical input', t => {
  const cycle = inspect(t, 'claude-project', [project(1,marker,'user',2),project(2,marker)])
  assert.equal(cycle.batch.coverage.reasons.order_uncertain, 2)
  const branch = inspect(t, 'claude-project', [project(1,'common'),project(2,marker),project(3,marker,'user',1)])
  assert.deepEqual(branch.text, ['common'])
  assert.equal(branch.batch.coverage.reasons.ambiguous_history, 2)
})

test('identical identities, late conflicts in both orders, independent same-text inputs', t => {
  for (const f of ['claude-project', 'paginated'] as const) {
    const row = (s: string) => f === 'paginated' ? page([block(s)]) : project(1,s)
    const base = f === 'paginated' ? [header(f)] : []
    const pair = inspect(t, f, [...base,row('a'),row('a')])
    assert.deepEqual(pair.text, ['a'])
    assert.equal(pair.batch.coverage.rows.duplicate, 1)
    for (const v of ['a','b']) {
      const conflict = inspect(t, f, [...base,row('a'),row('b'),row(v)])
      assert.equal(conflict.batch.coverage.reasons.identity_conflict, 3)
      assert.deepEqual(conflict.text, [])
    }
  }
})

test('Codex mode, version, source, additional fields and missing header isolation', t => {
  const h = header('legacy')
  const withSource = (source: unknown) => ({ ...h, payload: { ...h.payload, source } })
  const older = { ...h, payload: { ...h.payload, cli_version: '0.104.0', history_mode: undefined } }
  for (const head of [header('future'), '{', withSource('exec'), withSource({ subagent: {} }),
    { ...older, payload: { ...older.payload, cli_version: '9.9.9' } }]) {
    assert.deepEqual(inspect(t, 'legacy', [head,legacy(marker)]).text, [])
  }
  for (const head of [older, withSource('unknown'), { ...h, payload: { ...h.payload, cli_version: '9.9.9' } }]) {
    const a = inspect(t, 'legacy', [head,event({ type: 'novel' }),{ ...legacy('ok', 2), extra: true }])
    assert.deepEqual(a.text, ['ok'])
    assert.equal(a.batch.coverage.rows.unsupported, 1)
    assert.equal(a.batch.coverage.reasons.unknown_origin, 1)
  }
  assert.deepEqual(inspect(t,'legacy',[h,legacy(marker),header('future')]).text, [])
  assert.deepEqual(inspect(t,'legacy',[legacy(marker)]).text, [])
  assert.deepEqual(inspect(t,'paginated',[header('paginated'),legacy(marker),view(marker)]).text, [])
})

test('native boundaries, UTF-8 byte ranges, unlinked views and nested replacement history', t => {
  const input = { ...block('读A'), text_elements: [3,1].map(end => ({ byte_range: { start: 0, end } })) }
  const result = inspect(t, 'paginated', [header('paginated'),
    page([input, { type: 'image', url: marker }, block('B'), { type: 'unknown' }]),
    view(marker), { timestamp: run.asOf, type: 'compacted', payload: { message: marker, replacement_history: [legacy(marker)] } }
  ])
  const o = result.observations[1]!
  assert.deepEqual(o.fragments.map(f => f.kind), ['text','boundary','text','unknown'])
  assert.deepEqual(o.fragments[0]?.spans, [[0,3]])
  assert.ok(o.reasons.includes('invalid_span'))
  assert.deepEqual(result.text, ['读A','B'])
  assert.equal(result.batch.coverage.rows.duplicate, 0)
  assert.equal(result.batch.coverage.reasons.unlinked_view, 1)
})

test('candidate, observation, fallback, conflict, copy and local midnight', t => {
  const row = page([block('event')])
  const checks = (times: object) => inspect(t,'paginated',[header('paginated'), {
    ...row, timestamp: '2026-01-11T00:01:00Z', payload: { ...row.payload, ...times }
  }]).observations[1]!.clock
  assert.equal(checks({}).day,'2026-01-10')
  assert.equal(checks({ started_at_ms: null }).basis,'event')
  assert.equal(checks({ started_at_ms: null, completed_at_ms: 0 }).basis,'write')
  assert.equal(checks({ started_at_ms: null, completed_at_ms: 0 }).day,'2026-01-11')
  assert.equal(checks({ completed_at_ms: 1 }).basis, 'unknown')
  const fork = header('paginated')
  const a = inspect(t, 'paginated', [{ ...fork, payload: { ...fork.payload, forked_from_id: id(3),
    forked_from_ordinal_exclusive: 10 } }, page([block(marker)],9), page([block('new')],10)])
  assert.deepEqual(a.text, ['new'])
  assert.equal(a.observations[1]?.clock.basis, 'copy')
})

test('rollback counts complete turns including steers, before date filtering', t => {
  const roll = { ...event({ type: 'thread_rolled_back', num_turns: 1 }, 5), timestamp:'2026-02-01T01:00:00Z' }
  const rows = [header('legacy'),event({ type:'task_started', turn_id:'a' }),legacy(marker,2),
    legacy(marker,3),event({ type:'task_complete', turn_id:'a' },4),roll,legacy('new',6)]
  const result = inspect(t, 'legacy', rows, { ...run, through: '2026-01-31' })
  assert.deepEqual(result.text, ['new'])
  assert.equal(result.batch.coverage.reasons.withdrawn, 4)
  const broken = inspect(t, 'legacy', [rows[0],rows[2],roll,rows[6]])
  assert.deepEqual(broken.text, ['new'])
  assert.equal(broken.batch.coverage.reasons.withdrawn, undefined)
  assert.ok(broken.batch.coverage.reasons.ambiguous_history)
})

test('identity compares supported fields independent of formatting and key order', t => {
  const original = project(1,'a')
  const reordered = Object.fromEntries(Object.entries(original).reverse())
  const repeat = JSON.stringify({ extra: 23, ...reordered }).replaceAll('":', '" : ')
  const result = inspect(t,'claude-project',[original,repeat])
  assert.equal(result.batch.coverage.rows.duplicate,1)
  assert.deepEqual(result.text,['a'])
  const conflict = inspect(t,'claude-project',[original,{ ...original, timestamp: '2026-01-11T00:01:00Z' }])
  assert.equal(conflict.batch.coverage.reasons.identity_conflict,2)
  assert.deepEqual(conflict.text,[])
})

test('common effective prefix only, independent of file order and failed versions', t => {
  const make = (value: string) => fixture(t,'legacy',lines([header('legacy'),legacy('common'),legacy(value,2)]))
  const a = make('one'), b = make('two')
  for (const order of [[a,b],[b,a]]) {
    const text: string[] = []
    const result = scan(order,run,{ text: (_,__,v) => text.push(v) })
    assert.deepEqual(text,['common'])
    assert.equal(result.coverage.reasons.ambiguous_history,2)
    assert.equal(result.coverage.rows.duplicate,2)
  }
  const text: string[] = []
  scan([a,b],run,{ beforeVerify: n => { if (n === 2) writeFileSync(b.path, '{}') },
    text: (_,__,v) => text.push(v) })
  assert.deepEqual(text,['common','one'])
})

test('a withdrawal in one version invalidates an otherwise identical prefix', t => {
  const original = [header('legacy'), event({type:'task_started',turn_id:'t'}),
    legacy(marker,2),event({type:'task_complete',turn_id:'t'},3)]
  const rolled = [...original,event({ type:'thread_rolled_back',num_turns:1 },4)]
  const text: string[] = []
  const result = scan([original,rolled].map(r => fixture(t,'legacy',lines(r))),run,
    { text: (_,__,v) => text.push(v) })
  assert.equal(result.coverage.rows.candidate,0)
  assert.deepEqual(text,[])
})

test('compaction, inherited and harness context are not native input', t => {
  const rows = ['compaction_output','inherited_user_message','harness_authored_configuration']
    .map((flag,i) => ({ ...legacy(marker,i+1),metadata:{ [flag]:true } }))
  const result = inspect(t,'legacy',[header('legacy'), ...rows,
    { ...legacy('ok',4), metadata:{ user_input_order: 8 } }])
  assert.deepEqual(result.text,['ok'])
  assert.equal(result.observations[4]?.inputOrder,8)
})

test('a tool group preserves question slots without treating a hook result as an answer', t => {
  const a = inspect(t,'claude-project',[
    project(1,'ask'),
    project(2,[{ type:'tool_use', id:'q', name:'AskUserQuestion',input:{
      questions:[{options:[marker,marker]}, {options:[marker,marker,marker]}]
    } }],'assistant'),
    project(3,[{type:'tool_result',tool_use_id:'q',content:marker}])
  ])
  assert.deepEqual(a.text,['ask'])
  assert.deepEqual(a.observations[1]?.fragments[0]?.questions,[{position:0,options:2},{position:1,options:3}])
  assert.deepEqual(a.observations[2]?.links.at(-1),{kind:'answer',state:'unresolved',block:0})
  assert.ok(!JSON.stringify(a.observations).includes(marker))
})

test('disputed branches quarantine dependent assistant output', t => {
  const a = inspect(t,'claude-project',[project(1,'base'),project(2,marker),project(3,marker,'assistant'),
    project(4,marker,'user',1),project(5,marker,'assistant')])
  assert.deepEqual(a.text,['base'])
})

test('a late reread failure rejects that file and preserves independent sources', t => {
  const a = fixture(t,'legacy',lines(ordinary('legacy')))
  const b = fixture(t,'claude-project',lines(ordinary('claude-project')))
  const result = scan([a,b],run,{ text: row => { if (row.file === 1) writeFileSync(a.path,'{}') } })
  assert.equal(result.status,'complete')
  assert.deepEqual(result.files.map(f => f.status),['rejected','verified'])
  assert.equal(result.coverage.rows.candidate,2)
})
