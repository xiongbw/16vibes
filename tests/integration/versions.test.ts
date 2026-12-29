import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { scan, scanCoverage, type Input } from '../../src/reader/index.js'
import { coverageReport } from '../../src/local/coverage.js'
import { Session } from '../../src/local/session.js'
import { Scope } from '../../src/web/Scope.js'
import { Coverage } from '../../src/web/Report.js'
import { words } from '../../src/web/words.js'
import { event, fixture, header, id, lines, thread, page, block, marker, run, ordinary } from '../fixtures/sessions.js'

const name = (version = '') => 'rollout-2026-01-10T11-00-00-' + thread + (version && '_' + version) + '.jsonl'
const input = (n: number, text: string) => page([block(text)], n)
const prefix = [header('paginated'),input(1,'保留 A')]
const original = [...prefix,input(2,marker)]
function child(parent = thread, end = 2, rows: unknown[] = prefix) {
  const h = header('paginated')
  return { ...h, ordinal:end, payload:{ ...h.payload, history_base:{
    thread_id:parent, end_ordinal_exclusive:end, end_byte_offset:Buffer.byteLength(lines(rows,true))
  } } }
}
const update = [child(),input(3,'C')]
function file(t: TestContext, rows: unknown[], version = '') {
  return fixture(t,'paginated',lines(rows,true),name(version))
}

function verify(files: Input[], expected: string[], unresolved = false) {
  for (const selection of [files,files.toReversed()]) {
    const texts: string[] = []
    const batch = scan(selection,run,{text:(_ref,_position,text) => texts.push(text)})
    assert.equal(batch.status,'complete')
    assert.deepEqual(texts.sort(),expected.toSorted())
    assert.equal(!!batch.coverage.reasons.unresolved_version,unresolved)
    assert.deepEqual(scanCoverage(selection,run,{}),batch)
    assert.equal(batch.coverage.rows.candidate,expected.length)
    for (const secret of [marker,thread,id(8)]) assert.ok(!JSON.stringify(batch).includes(secret))
  }
}

test('Codex revert joins a verified prefix and suffix before delivery, including nested reverts', t => {
  const a = file(t,original)
  const b = file(t,[...update,input(4,marker)],id(8))
  const c = file(t,[child(id(8),4,update),input(5,'D')],id(9))
  verify([a,file(t,update,id(8))],['保留 A','C'])
  verify([a,b,c],['保留 A','C','D'])
  verify([a,b,c,b],['保留 A','C','D'])
  verify([a,b,c,file(t,original),file(t,[...update,input(4,marker)],id(8))],['保留 A','C','D'])
  const result = scan([a,b,c],run)
  assert.equal(result.coverage.reasons.withdrawn,2)
  assert.equal(result.coverage.reasons.missing_parent,undefined)
  assert.equal(scan([a,b,c],{...run,from:'2026-01-11'}).coverage.rows.candidate,0)
})

test('a verified version header preserves rollback across completed turns only', t => {
  const turn = (n: number, text: string) => [
    event({ type:'task_started', turn_id:id(n + 1) },n),
    input(n + 1,text),
    event({ type:'task_complete', turn_id:id(n + 1) },n + 2)
  ]
  const rows = [header('paginated'),...turn(1,'keep'),...turn(4,marker)]
  const root = file(t,rows)
  const rollback = (n: number, count = 1) => event({ type:'thread_rolled_back', num_turns:count },n)
  const boundary = child(thread,7,rows)
  const next = (tail: unknown[]) => file(t,[boundary,...tail],id(8))
  verify([file(t,[...rows,rollback(7)])],['keep'])
  verify([root,next([rollback(8)])],['keep'])
  verify([root,next([...turn(8,'new'),rollback(11,2)])],['keep'])
  verify([root,next([rollback(8,3)])],[])
  verify([root,next([input(8,'no boundary'),rollback(9)])],[])
  verify([root,file(t,[child(thread,6,rows.slice(0,6)),rollback(7)],id(8))],[])
  const nested = child(id(8),8,[boundary])
  verify([root,next([]),file(t,[nested,rollback(9)],id(9))],['keep'])
})

test('incomplete or conflicting Codex versions never replay disputed bodies', t => {
  const a = file(t,original)
  const b = file(t,update,id(8))
  const wrongOffset = child()
  wrongOffset.payload.history_base.end_byte_offset--
  const wrongOrdinal = child()
  wrongOrdinal.ordinal++
  for (const group of [
    [b], [a,file(t,[wrongOffset,input(3,'C')],id(8))],
    [a,file(t,[wrongOrdinal,input(3,'C')],id(8))],
    [a,file(t,[child(id(8)),input(3,'C')],id(8))],
    [a,file(t,[child(id(9)),input(3,'C')],id(8))],
    [a,file(t,[child(),input(4,'gap')],id(8))],
    [a,b,file(t,update,id(9))], [a,file(t,ordinary('legacy'),id(8))],
    [a,file(t,['{'],id(8))], [a,file(t,[],id(8))],
    [a,b,file(t,[child(),input(3,'different')],id(8))]
  ]) verify(group,[],true)
  const other = fixture(t,'paginated',lines(ordinary('paginated')).replaceAll(thread,id(90)),name().replace(thread,id(90)))
  assert.equal(scanCoverage([a,b,other,file(t,update,id(9))],run,{}).coverage.rows.candidate,2)
  assert.equal(scanCoverage([a,b],run,{beforeVerify(n) {
    if (n === 2) writeFileSync(b.path,'')
  }}).coverage.rows.candidate,0)
})

test('version discovery is metadata-only and partial consent cannot revive the original suffix', async t => {
  const root = join(realpathSync(file(t,[]).path),'..','sessions')
  const dir = join(root,'2026','01','10')
  mkdirSync(dir,{recursive:true})
  writeFileSync(join(dir,name()),lines(original,true))
  writeFileSync(join(dir,name(id(8))),lines(update,true))
  writeFileSync(join(dir,name('not-an-id')),'')
  const session = new Session({ codex:root, claude:root },undefined,()=>run.asOf)
  const reply = await session.handle({ action:'find', source:'codex', kind:'standard', recursive:false, terminal:false })
  const initial = structuredClone(reply)
  const selected = reply.files!.filter(f=>f.checked)
  assert.equal(selected.length,2)
  assert.ok(selected.every(f=>f.standard))
  const dates = { period:'all' as const, zone:'UTC', from:'all', through:'2026-02-28' }
  const ids = [selected.find(f=>f.name===name())!.id]
  const review = await session.handle({ action:'review', ids, dates })
  assert.ok(review.grant)
  await session.handle({ action:'start', grant:review.grant })
  const result = await waitForResult()
  async function waitForResult() {
    for (let i=0;i<300;i++) {
      const status = await session.handle({action:'status'})
      if (status.report) return status.report
      await new Promise(resolve=>setTimeout(resolve,10))
    }
    assert.fail('version check did not finish')
  }
  assert.equal(result.status,'coverage')
  assert.equal(result.files.length,1)
  assert.equal(result.candidates,0)
  assert.equal(result.issues.version_unchecked,1)
  const full = coverageReport({selection:selected.map(f=>({source:f.source,path:join(dir,f.name)})),run},()=>{})
  assert.equal(full.status,'coverage')
  assert.equal(full.candidates,2)
  for (const lang of ['en','zh-CN'] as const) {
    const t = words(lang)
    const html = renderToStaticMarkup(createElement(Scope,{lang,initial,
      request:async()=>assert.fail(),advance:()=>assert.fail()}))
    assert.ok(html.includes(t.versions+' (2/2)'))
    assert.ok(renderToStaticMarkup(createElement(Coverage,{lang,data:result})).includes(t.versionGap))
    assert.ok(renderToStaticMarkup(createElement(Coverage,{lang,data:result})).includes(t.versionSelection))
    assert.ok(!renderToStaticMarkup(createElement(Coverage,{lang,data:full})).includes(t.versionGap))
  }
})

test('all-selected version failures explain the blocked history without blaming selection', t => {
  const a = file(t,original)
  const b = file(t,update,id(8))
  const offset = child()
  offset.payload.history_base.end_byte_offset--
  const independent = fixture(t,'claude-project',lines(ordinary('claude-project')))
  const fork = child()
  const withFork = { ...fork,payload:{ ...fork.payload,forked_from_id:id(16),forked_from_ordinal_exclusive:2 } }
  const cases: [Input[],string][] = [
    [[a,file(t,[withFork],id(8))],'version_fork'],
    [[a,file(t,ordinary('legacy'),id(8))],'version_header'],
    [[a,b,file(t,update,id(9))],'version_branch'],
    [[a,file(t,[offset],id(8))],'version_offset'],
    [[a,file(t,[child(),input(4,'gap')],id(8))],'version_order'],
    [[a,file(t,[child(),'{'],id(8))],'version_record'],
    [[a,file(t,['{'],id(8))],'version_incomplete'],
    [[a,b,file(t,[child(),input(3,'different')],id(8))],'version_conflict'],
    [[b],'version_incomplete']
  ]
  for (const [group,reason] of cases) for (const selection of [group,group.toReversed(),[...group,independent]]) {
    const data = coverageReport({selection,run},()=>{})
    assert.equal(data.status,'coverage')
    assert.equal(data.candidates,selection.includes(independent) ? 2 : 0)
    assert.ok(Object.keys(data.issues).includes(reason))
    assert.ok(!Object.keys(data.issues).includes('version_unchecked'))
    assert.equal(data.issues.missing_parent,undefined)
    for (const lang of ['en','zh-CN'] as const) {
      const html = renderToStaticMarkup(createElement(Coverage,{data,lang}))
      assert.ok(html.includes(words(lang).versionGap))
      assert.doesNotMatch(html,/是否都已勾选|未勾选|Check that all versions|unchecked version/i)
      assert.ok(!html.includes(marker))
    }
  }
})
