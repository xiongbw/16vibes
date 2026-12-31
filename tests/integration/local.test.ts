import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { join } from 'node:path'
import { readFileSync, appendFileSync, linkSync, utimesSync, realpathSync, mkdirSync, truncateSync, renameSync, symlinkSync, writeFileSync } from 'node:fs'
import { setTimeout as pause } from 'node:timers/promises'
import { at, block, fixture, legacy, lines, marker, ordinary, page, profiles, project, thread, run } from '../fixtures/sessions.js'
import { discover } from '../../src/local/discovery.js'
import { dialog } from '../../src/local/picker.js'
import { Session, type Action } from '../../src/local/session.js'
import { serve } from '../../src/local/server.js'
import { coverageReport } from '../../src/local/coverage.js'
import { resolveDates } from '../../src/local/scope.js'
import { scan } from '../../src/reader/index.js'
import { reviewFile } from '../../src/reader/review.js'

const dates = { period: '90' as const, zone: 'UTC', from: '2025-12-01', through: '2026-02-28' }
const find = { action: 'find', kind: 'standard', source: 'codex', terminal: false, recursive: false } as const
function tree(t: TestContext) {
  const root = join(realpathSync(fixture(t, 'legacy', '', 'seed.jsonl').path), '..')
  const bucket = join(root, '2026', '01', '10')
  mkdirSync(bucket, { recursive: true })
  const file = join(bucket, 'rollout-2026-01-10T11-00-00-' + thread + '.jsonl')
  writeFileSync(file, lines(ordinary('legacy')))
  writeFileSync(join(bucket, marker + '.jsonl'), 'broken')
  return { root, bucket, file, roots: { codex: root, claude: root } }
}

test('standard, shallow, recursive and direct discovery enforce exclusions and opt-in defaults', async t => {
  const { root, bucket, file } = tree(t)
  const signal = new AbortController().signal
  mkdirSync(join(bucket, 'subagents'))
  for (const name of ['history','agent-1','subagents/other']) writeFileSync(join(bucket, name + '.jsonl'), '')
  const rows = await discover('codex', 'standard', [root], false, signal)
  assert.deepEqual(rows.entries.map(e => e.meta.checked), [true, false])
  assert.deepEqual((await discover('codex','folder',[root],false,signal)).entries.map(e => e.meta.name), ['seed.jsonl'])
  assert.equal((await discover('codex','folder',[root],true,signal)).entries.length, 3)
  const renamed = join(bucket, marker + '.jsonl')
  assert.deepEqual((await discover('claude','files',[file, renamed, file], false, signal)).entries.map(e => e.meta.checked), [true,true])
  linkSync(renamed, join(bucket,'copy.jsonl'))
  assert.equal((await discover('codex','folder',[bucket],false,signal)).entries.length, 1)
  const claude = join(root,'project')
  mkdirSync(claude)
  writeFileSync(join(claude, thread + '.jsonl'), '')
  assert.equal((await discover('claude','standard',[root],false,signal)).entries[0]!.meta.checked, true)
})

test('reviewed input rejects leaf, parent, hard link and in-place changes before a single observation', t => {
  for (const change of ['replace','append','hard','directory','leaf']) {
    const { file, bucket } = tree(t)
    const reviewed = reviewFile(file)
    if (change === 'directory') {
      renameSync(bucket, bucket + '-moved')
      symlinkSync(bucket + '-moved', bucket, 'junction')
    } else if (change === 'hard') linkSync(file, file + '.copy')
    else if (change === 'append') writeFileSync(file, 'x', { flag: 'a' })
    else {
      renameSync(file, file + '.old')
      if (change === 'leaf') symlinkSync(file + '.old', file)
      else writeFileSync(file, lines(ordinary('legacy')))
    }
    const result = scan([{ path: file, reviewed, source: 'codex' }], run, { observation: () => assert.fail() })
    assert.equal(result.status, 'complete')
    assert.equal(result.files[0]!.status, 'rejected')
    assert.equal(result.files[0]!.coverage.rows.candidate, 0)
  }
})

test('Mac picker distinguishes cancellation from a confirmed selection without URLs', () => {
  const app = { setActivationPolicy() {}, activateIgnoringOtherApps() {} }
  for (const folder of [true,false]) {
    const script = dialog('darwin',folder)!.args.at(-1)!
    const runPanel = (response: number, paths: string[]) => {
      const panel = {
        runModal: response,
        URLs: { count:paths.length, objectAtIndex: (i:number) => ({ path:paths[i] }) }
      }
      return JSON.parse(runInNewContext(script, {
        ObjC: { import() {}, unwrap: (value:string) => value },
        $: { NSLocale:{preferredLanguages:{firstObject:'zh-CN'}}, NSApplication:{ sharedApplication:app }, NSOpenPanel:{ openPanel:panel } }
      }))
    }
    const paths = folder ? ['/synthetic/文件夹 B'] : ['/synthetic/a.jsonl','/synthetic/b.jsonl']
    assert.deepEqual(runPanel(1,paths),paths)
    assert.deepEqual(runPanel(0,paths),[])
    assert.throws(() => runPanel(1,[]))
    assert.throws(() => runPanel(-1,paths))
  }
})

test('fixed picker commands, direct terminal entry, cancellation, one-use grants and rollover', async t => {
  for (const platform of ['darwin','linux','win32']) for (const folder of [true,false]) {
    const command = dialog(platform, folder)!
    assert.ok(command.file && command.args.length)
    assert.ok(!JSON.stringify(command).includes(marker))
  }
  const { roots, file } = tree(t)
  let now = run.asOf
  const session = new Session(roots, async p => p.terminal ? [file] : p.kind === 'files' ? null : [], () => now)
  const manual = { ...find, kind: 'files' } as const
  const terminal = { ...manual, terminal: true }
  await assert.rejects(session.handle({ ...find, terminal:true }))
  const { files } = await session.handle(terminal)
  assert.equal(files!.length, 1)
  assert.equal((await session.handle(manual)).error, 'unavailable')
  assert.equal((await session.handle({ ...find, kind: 'folder' })).error, 'cancelled')
  assert.deepEqual((await session.handle({ action: 'status' })).files, files)
  const ids = files!.map(f => f.id)
  const a = { action: 'review', ids, dates } as const
  await assert.rejects(session.handle({ ...a, ids: [file] }))
  const grant = (await session.handle(a)).grant!
  now += 86400000
  assert.equal((await session.handle({ action: 'start', grant })).error, 'changed')
  await assert.rejects(session.handle({ action: 'start', grant }))
  assert.deepEqual((await session.handle({ action: 'home' })), {})
  assert.deepEqual((await session.handle({ action: 'status' })).files, [])
})

test('calendar presets include today and handle leap days', () => {
  assert.equal(resolveDates(dates, run.asOf).from, dates.from)
  assert.equal(resolveDates({ ...dates, period: '7' }, run.asOf).from, '2026-02-22')
  assert.equal(resolveDates({ ...dates, period: 'year' }, Date.parse('2024-02-29')).from, '2023-03-01')
  const custom = { ...dates, period:'custom' as const, from:'2022-01-01', through:'2022-01-01' }
  assert.equal(resolveDates(custom,run.asOf).from,custom.from)
  assert.throws(() => resolveDates({ ...custom, from:'2021-12-31' },run.asOf))
  assert.equal(resolveDates({ ...dates, period:'all' },run.asOf).from,'all')
  assert.throws(() => resolveDates({ ...dates, period: 'custom', through: '2027-01-01' }, run.asOf))
})

test('standard discovery keeps January sessions with a December follow-up in the last 90 days', async t => {
  const timestamp = '2026-12-20T11:00:00Z'
  const instant = Date.parse(timestamp)
  const window = resolveDates({ ...dates, zone:'Asia/Shanghai' }, Date.parse('2026-12-27T12:00:00+08:00'))
  assert.equal(window.from,'2026-09-29')
  for (const format of profiles) {
    const { root, file } = tree(t)
    const source = format === 'claude-project' ? 'claude' : 'codex'
    const path = source === 'claude' ? join(root,'project',thread + '.jsonl') : file
    if (source === 'claude') mkdirSync(join(root,'project'))
    writeFileSync(path,lines(ordinary(format),true))
    const item = page([block('Continue.')],4)
    const row = format === 'claude-project' ? { ...project(5,'Continue.'), timestamp }
      : format === 'legacy' ? { ...legacy('Continue.',4), timestamp }
      : { ...item, timestamp, payload:{ ...item.payload, started_at_ms:instant, completed_at_ms:instant } }
    appendFileSync(path,lines([row],true))
    // A restored file can also have an old modification time.
    utimesSync(path,new Date(at),new Date(at))
    const { entries } = await discover(source,'standard',[root],false,new AbortController().signal)
    const selection = entries.filter(e => e.meta.checked).map(e => ({ source:e.meta.source, path:e.path, reviewed:e.reviewed }))
    assert.deepEqual(selection.map(e => e.path),[path])
    const check = (from: string) => coverageReport({ selection, run:{ ...window, from } }, () => {})
    const recent = check(window.from)
    assert.equal(recent.status,'coverage')
    assert.equal(recent.candidates,1,format)
    assert.deepEqual(recent.days,['2026-12-20'])
    const all = check('all')
    assert.equal(all.status,'coverage')
    assert.equal(all.candidates,3,format)
    assert.deepEqual(all.days,['2026-01-10','2026-12-20'])
  }
})

test('loopback launch rejects foreign and stale requests, keeps coverage separate and ends on exit', async t => {
  const { roots, file } = tree(t)
  const app = await serve(new Session(roots, undefined, () => run.asOf))
  t.after(app.close)
  const { origin, hash } = new URL(app.url)
  const headers = { origin, authorization: 'Bearer ' + hash.slice(1), 'content-type': 'application/json' }
  const post = (a: object, patch = {}) => fetch(origin + '/api', { method: 'POST', headers: { ...headers, ...patch }, body: JSON.stringify(a) })
  const call = async (a: Action) => (await post(a)).json() as Promise<import('../../src/local/session.js').Reply>
  const page = await fetch(origin)
  assert.equal(page.headers.get('cache-control'), 'no-store')
  const html = await page.text()
  assert.ok(!html.includes(hash.slice(1)))
  const script = html.match(/src="(\/assets\/[\w-]+\.js)"/)?.[1]
  assert.ok(script)
  const bundle = await (await fetch(origin + script)).text()
  assert.doesNotMatch(bundle, /View a sample|Next sample|End session|Session ended|查看示例报告|结束体验|体验已结束/)
  assert.ok(bundle.includes(readFileSync(new URL('../../../THIRD_PARTY_NOTICES.md', import.meta.url), 'utf8')))
  for (const patch of [{ origin: 'null' }, { origin: 'http://localhost' }, { authorization: '' }, { authorization: 'Bearer test' }]) {
    assert.equal((await post(find, patch)).status, 403)
  }
  assert.equal((await post({ ...find, path: file })).status, 403)
  assert.equal((await fetch(origin + '/api')).status, 403)
  const list = await call(find)
  assert.ok(!JSON.stringify(list).includes(roots.codex))
  const ids = list.files!.filter(f => f.checked).map(f => f.id)
  assert.equal(ids.length, 1)
  const grant = (await call({ action: 'review', ids, dates })).grant!
  assert.ok((await call({ action: 'start', grant })).progress)
  let reply
  for (let i = 0; i < 200; i++) {
    reply = await call({ action: 'status' })
    if (!reply.progress) break
    await pause(10)
  }
  assert.equal(reply!.report!.status, 'coverage')
  assert.equal(reply!.report!.files.length, 1)
  assert.equal(reply!.report!.candidates, 2)
  for (const token of [marker, thread, file, grant, '先比较布局']) assert.ok(!JSON.stringify(reply).includes(token))
  const restored = await call({ action: 'edit' })
  assert.deepEqual(restored.dates, dates)
  assert.deepEqual(restored.files, list.files)
  assert.ok(!restored.grant && !restored.progress)
  assert.equal((await call({ action: 'start', grant })).error, 'invalid')
  await call({ action: 'exit' })
  await assert.rejects(fetch(origin))
})

test('disconnected service expires without an unload notification', async t => {
  const app = await serve(new Session(tree(t).roots), { disconnect: 40, idle: 5000 })
  t.after(app.close)
  await pause(150)
  await assert.rejects(fetch(app.url))
})

test('idle service warns and expires even when the browser polls', async t => {
  const app = await serve(new Session(tree(t).roots), { disconnect: 5000, idle: 300 })
  t.after(app.close)
  const { origin, hash } = new URL(app.url)
  const headers = { origin, authorization: 'Bearer ' + hash.slice(1), 'content-type': 'application/json' }
  const poll = (action: string) => fetch(origin + '/api', { method:'POST', headers, body:JSON.stringify({ action }) })
  await pause(170)
  for (const action of ['ping','status']) {
    const reply = await (await poll(action)).json() as { warn?: boolean }
    assert.equal(reply.warn,true)
  }
  await pause(220)
  await assert.rejects(fetch(origin))
})

test('direct pick opts into one listed backup, repeated discovery never rebinds the tool', async t => {
  const { roots, bucket } = tree(t)
  const session = new Session(roots, async () => [join(bucket,marker + '.jsonl')])
  const first = await session.handle(find)
  const backup = first.files!.find(f => !f.standard)!
  assert.equal(backup.checked, false)
  const pick = { ...find, kind:'files' } as const
  assert.deepEqual((await session.handle(pick)).selected, [backup.id])
  const second = await session.handle({ ...pick, source:'claude' })
  assert.equal(second.files!.length, 2)
  assert.ok(second.files!.every(f => f.source === 'codex' && f.checked))
  assert.equal(second.skipped, 1)
})

test('explicit retry refreshes an appended or replaced file and requires fresh approval', async t => {
  const { roots, file } = tree(t)
  const session = new Session(roots, async () => [file], () => run.asOf)
  const pick = { ...find, kind: 'files' } as const
  const first = await session.handle(pick)
  let id = first.files![0]!.id
  for (const change of ['append', 'replace']) {
    const review: Action = { action: 'review', ids: [id], dates }
    if (change === 'append') appendFileSync(file, '\n')
    else {
      renameSync(file, file + '.old')
      writeFileSync(file, lines(ordinary('legacy')))
    }
    const rediscovered = await session.handle(find)
    assert.deepEqual(rediscovered.files!.filter(f => f.standard).map(f => f.id), [id])
    const other = await session.handle({ ...pick, source: 'claude' })
    assert.equal(other.repeated, 1)
    assert.ok(other.files!.every(f => f.source === 'codex'))
    const { grant } = await session.handle(review)
    const retry = await session.handle(pick)
    assert.equal(retry.files!.length, 2) // standard discovery also listed an unchecked backup
    const fresh = retry.files!.find(f => f.standard)!
    assert.equal(fresh.bytes, reviewFile(file).size)
    assert.notEqual(fresh.id, id)
    assert.deepEqual(retry.selected, [fresh.id])
    await assert.rejects(session.handle({ action: 'start', grant: grant! }))
    await assert.rejects(session.handle(review))
    id = fresh.id
  }
  const { grant } = await session.handle({ action: 'review', ids: [id], dates })
  await session.handle({ action: 'start', grant: grant! })
  for (let i = 0; i < 200; i++) {
    const reply = await session.handle({ action: 'status' })
    if (reply.progress) { await pause(10); continue }
    assert.equal(reply.report?.status, 'coverage')
    assert.equal(reply.report.candidates, 2)
    return
  }
  assert.fail('worker timed out')
})

test('discard late picks and invalidate stale review when returning home', async t => {
  const { roots, file } = tree(t)
  let finish!: (paths: string[]) => void
  const session = new Session(roots, () => new Promise(resolve => { finish = resolve }), () => run.asOf)
  const pending = session.handle({ ...find, kind: 'files' })
  await session.handle({ action: 'home' })
  finish([file])
  assert.equal((await pending).error, 'cancelled')
  assert.deepEqual((await session.handle({ action:'status' })).files, [])
  const rows = await session.handle(find)
  const ids = [rows.files![0]!.id]
  const { grant } = await session.handle({ action:'review', ids, dates })
  await session.handle({ action:'home' })
  await assert.rejects(session.handle({ action:'start', grant: grant! }))
  await assert.rejects(session.handle({ action:'review', ids, dates }))
})

test('worker receives review metadata and withholds replaced files even after approval', async t => {
  const { roots, file } = tree(t)
  const session = new Session(roots,undefined,() => run.asOf)
  const inputs = await session.handle(find)
  const ids = inputs.files!.filter(f => f.checked).map(f => f.id)
  const { grant } = await session.handle({ action:'review', ids, dates })
  renameSync(file,file + '.old')
  writeFileSync(file,lines(ordinary('legacy')))
  await session.handle({ action:'start', grant:grant! })
  for (let i = 0; i < 200; i++) {
    const reply = await session.handle({action:'status'})
    if (reply.progress) { await pause(10); continue }
    assert.equal(reply.report?.status,'unavailable')
    assert.deepEqual(reply.report.files[0]!.reasons,['file_changed'])
    return
  }
  assert.fail('worker timed out')
})

test('review refuses oversized selections before granting access, even for short windows', async t => {
  const { roots, file, bucket } = tree(t)
  const other = join(bucket, 'extra.jsonl')
  truncateSync(file, 1024 ** 3)
  writeFileSync(other, 'x')
  const session = new Session(roots, undefined, () => run.asOf)
  const { files } = await session.handle(find)
  const ids = files!.map(f => f.id)
  const review = { action: 'review', dates, ids: ids.slice(0, 1) } as const
  const { grant } = await session.handle(review)
  assert.ok(grant)
  assert.deepEqual(await session.handle({ ...review, ids }), { error: 'oversize' })
  await assert.rejects(session.handle({ action: 'start', grant }))
  assert.deepEqual(await session.handle({ ...review, ids,
    dates: { ...dates, period: '7', from: '2026-02-22' } }), { error: 'oversize' })
  assert.ok((await session.handle({ ...review, ids: ids.slice(1) })).grant)
})

test('combine, remove and rediscover sources without losing a selection on empty or cancelled discovery', async t => {
  const { root, roots } = tree(t)
  const session = new Session(roots, async () => [], () => run.asOf)
  const original = (await session.handle(find)).files!
  const claude = { ...find, source:'claude' } as const
  assert.deepEqual((await session.handle(claude)).files, original)
  assert.equal((await session.handle({ ...claude, kind:'files' })).error, 'cancelled')
  assert.deepEqual((await session.handle({ action:'status' })).files, original)
  const project = join(root,'project')
  mkdirSync(project)
  writeFileSync(join(project,thread + '.jsonl'), '')
  const both = (await session.handle(claude)).files!
  assert.deepEqual(both.map(f => f.source), ['codex','codex','claude'])
  assert.equal((await session.handle(find)).repeated, 2)
  const grant = await session.handle({ action:'review', ids:[original[0]!.id], dates })
  assert.ok(grant.grant)
  assert.deepEqual((await session.handle({ action:'remove', source:'claude' })).files,original)
  await assert.rejects(session.handle({ action:'start', grant:grant.grant! }))
  assert.deepEqual((await session.handle({ action:'remove', source:'codex' })).files, [])
  const fresh = (await session.handle(find)).files!
  assert.deepEqual(fresh.map(f => f.name), original.map(f => f.name))
  assert.notEqual(fresh[0]!.id, original[0]!.id)
  await assert.rejects(session.handle({ action:'review', ids:[original[0]!.id], dates }))
})

for (const change of ['append','move']) test('style retries retire changed snapshots after ' + change, async t => {
  const { roots, file } = tree(t)
  const other = realpathSync(fixture(t,'legacy',lines(ordinary('legacy')),'stable.jsonl').path)
  const session = new Session(roots,async () => [other,file],() => run.asOf)
  t.after(() => session.clear())
  const pick = { ...find, kind:'files' } as const
  const first = (await session.handle(pick)).files!
  const old = first.find(f => f.name.startsWith('rollout-'))!
  const stable = first.find(f => f !== old)!
  const review = (ids:string[]) => session.handle({ action:'reviewStyle', ids, dates })
  async function analyze(grant:string) {
    await session.handle({ action:'startStyle', grant })
    for (let i=0; i<300; i++) {
      const reply = await session.handle({action:'status'})
      if (!reply.progress) {
        assert.ok(reply.report?.status === 'style')
        return reply.report
      }
      await pause(10)
    }
    assert.fail('worker timed out')
  }
  const ids = [stable.id,old.id]
  const { grant } = await review(ids)
  if (change === 'move') renameSync(file,file + '.old')
  else appendFileSync(file,'\n')
  const blocked = await analyze(grant!)
  assert.ok(blocked.blocked && blocked.changed)
  assert.ok(!('changedFiles' in blocked))
  assert.equal(blocked.sessions,0)
  assert.ok(!JSON.stringify(blocked).includes(old.name))
  const edit = await session.handle({action:'edit'})
  assert.deepEqual(edit.dates,dates)
  assert.deepEqual(edit.files!.find(f => f.id === stable.id),stable)
  assert.deepEqual(edit.files!.find(f => f.id === old.id),{...old,checked:false,stale:true})
  await assert.rejects(review(ids))
  await assert.rejects(session.handle({action:'startStyle',grant:grant!}))
  const retry = await analyze((await review([stable.id])).grant!)
  assert.equal(retry.sessions,1)
  assert.equal(retry.blocked,false)
  await session.handle({action:'edit'})
  if (change === 'move') renameSync(file + '.old',file)
  const refreshed = (await session.handle(pick)).files!.find(f => f.name === old.name)!
  assert.notEqual(refreshed.id,old.id)
  assert.ok(refreshed.checked && !refreshed.stale)
  await assert.rejects(review(ids))
  assert.equal((await analyze((await review([refreshed.id])).grant!)).sessions,1)
})

test('rescan refreshes only prior selections of the same identity and never replays a grant', async t => {
  const {roots,file} = tree(t)
  const moved = realpathSync(fixture(t,'legacy',lines(ordinary('legacy')),'move.jsonl').path)
  const unchecked = realpathSync(fixture(t,'legacy',lines(ordinary('legacy')),'omit.jsonl').path)
  const session = new Session(roots,async()=>[file,moved,unchecked],()=>run.asOf)
  t.after(()=>session.clear())
  await assert.rejects(session.handle({action:'rescan'}))
  const first = (await session.handle({...find,kind:'files'})).files!
  const ids = first.filter(f=>f.name!=='omit.jsonl').map(f=>f.id)
  const review = (ids:string[])=>session.handle({action:'reviewStyle',ids,dates})
  const grant = (await review(ids)).grant!
  appendFileSync(file,'\n')
  renameSync(moved,moved+'.old')
  writeFileSync(moved,'{}')
  writeFileSync(file+'.new.jsonl','{}')
  const analyze = async (key:string) => {
    await session.handle({action:'startStyle',grant:key})
    for (let i=0; i<300; i++) {
      const r = await session.handle({action:'status'})
      if (r.progress) { await pause(10); continue }
      assert.ok(r.report?.status === 'style')
      return r.report
    }
    assert.fail('worker timed out')
  }
  const blocked = await analyze(grant)
  assert.equal(blocked.changedCount,2)
  assert.equal(blocked.diagnostics,undefined)
  assert.ok(!('changedFiles' in blocked))
  const retry = await session.handle({action:'rescan'})
  assert.deepEqual(retry.rescanned,{grown:1,skipped:1})
  assert.deepEqual(retry.dates,dates)
  assert.equal(retry.files!.length,3)
  assert.equal(retry.files!.find(f=>f.name==='move.jsonl')!.stale,true)
  const refreshed = retry.files!.filter(f=>f.checked)
  assert.equal(refreshed.length,1)
  assert.ok(!ids.includes(refreshed[0]!.id))
  assert.equal((await session.handle({action:'status'})).progress,undefined)
  await assert.rejects(session.handle({action:'rescan'}))
  await assert.rejects(session.handle({action:'startStyle',grant}))
  await assert.rejects(review(ids))
  assert.equal((await analyze((await review([refreshed[0]!.id])).grant!)).sessions,1)
})

test('timeouts preserve reviewed files and a user abort takes precedence', async t => {
  const { roots, file } = tree(t)
  const manual = { ...find, kind: 'folder' } as const
  const session = new Session(roots, async p => p.terminal ? [file] : 'pickerTimeout')
  const { files } = await session.handle({ ...find, kind:'files', terminal:true })
  assert.equal(files!.length, 1)
  assert.deepEqual(await session.handle(manual), {error:'pickerTimeout'})
  assert.deepEqual((await session.handle({action:'status'})).files,files)
  const pending = session.handle(manual)
  await session.handle({action:'cancel'})
  assert.deepEqual(await pending, {error:'cancelled'})
  assert.deepEqual((await session.handle({action:'status'})).files,files)
})

test('Windows folder selection uses the shell dialog and handles cancellation separately', () => {
  const script = dialog('win32',true)!.args.at(-1)!
  assert.match(script, /pickFolders = 0x20/)
  assert.match(script, /0x800704C7/)
  assert.doesNotMatch(script, /New-Object Windows.Forms.FolderBrowserDialog/)
})
