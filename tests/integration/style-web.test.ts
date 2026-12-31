import { counters } from '../../src/reader/diagnostics.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { realpathSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Session } from '../../src/local/session.js'
import { aggregateStyle } from '../../src/scoring/style.js'
import { standalone } from '../../src/web/export.js'
import { Scope } from '../../src/web/Scope.js'
import { words } from '../../src/web/words.js'
import { StyleView } from '../../src/web/StyleView.js'
import { styleLines, styleNames } from '../../src/web/styleCopy.js'
import { fixture, header, legacy, lines, marker, run } from '../fixtures/sessions.js'

function sources(n: number) {
  const empty = {selected:0,contributing:0,duplicate:0,empty:0,withheld:0,outside:0,subagent:0,damaged:0,unsupported:0,unidentified:0,versions:0,uncertain:0,single:0}
  return {claude:empty,codex:{...empty,selected:n,contributing:n}}
}

test('style consent is one-use, isolated and returns no message, path or individual lengths', async t => {
  const file = fixture(t,'legacy',lines([header('legacy'),legacy(marker)]),marker+'.jsonl')
  const session = new Session({ claude:'', codex:'' },async () => [realpathSync(file.path)],() => run.asOf)
  t.after(() => session.clear())
  const list = await session.handle({action:'find',kind:'files',source:'codex',recursive:false,terminal:false})
  async function review(action: 'reviewStyle'|'review'|'reviewHighlights') {
    const r = await session.handle({action,ids:[list.files![0]!.id],
      dates:{period:'all',zone:'UTC',from:'all',through:'2026-02-28'}})
    assert.ok(r.grant)
    return r.grant
  }
  for (const action of ['review','reviewHighlights'] as const)
    await assert.rejects(session.handle({action:'startStyle',grant:await review(action)}))
  for (const action of ['start','startHighlights'] as const)
    await assert.rejects(session.handle({action,grant:await review('reviewStyle')}))
  const start = {action:'startStyle',grant:await review('reviewStyle')} as const
  assert.ok((await session.handle(start)).progress)
  let result = await session.handle({action:'status'})
  for (let i=0; result.progress && i<300; i++) {
    await new Promise(resolve => setTimeout(resolve,10))
    result = await session.handle({action:'status'})
  }
  assert.deepEqual(result,{report:{status:'style',blocked:false,sessions:1,
    impact:{claude:{},codex:{short:{files:1,inputs:1},distributionShort:{files:1,inputs:1}}},
    diagnostics:{claude:counters(),codex:{...counters(),candidates:1,eligible:1,participating:1,used:1,short:1,distributionShort:1}},
    sources:{...sources(1),codex:{...sources(1).codex,single:1}},
    ...aggregateStyle([{source:'codex',code:'S???'}])}})
  await session.handle({action:'edit'})
  await assert.rejects(session.handle(start))
})

test('both languages show a character only for a fully supported style', () => {
  assert.equal(Object.keys(styleNames).length,16)
  for (const lang of ['en','zh-CN'] as const) {
    for (const [code,name] of Object.entries(styleNames)) {
      const v = {source:'codex',code}
      for (const votes of [[v],[v,v],[v,v,v]]) {
        const data = {status:'style' as const,blocked:false,sources:sources(votes.length),sessions:votes.length,...aggregateStyle(votes)}
        const html = renderToStaticMarkup(createElement(StyleView,{data,lang,live:true,edit:()=>{}}))
        assert.equal(html.includes(name[lang==='en'?0:1]),votes.length===3)
        assert.equal(html.includes('data-role='),votes.length===3)
        const preview = lang==='en' ? 'Preview share card' : '预览分享卡'
        assert.equal(html.includes(preview),votes.length===3)
        assert.ok(!renderToStaticMarkup(createElement(StyleView,{data,lang})).includes(preview))
        assert.ok(!renderToStaticMarkup(createElement(StyleView,{data:{...data,blocked:true},lang,live:true})).includes(preview))
        assert.equal(html.includes(data.code),votes.length===3)
        const line = styleLines[code as keyof typeof styleLines][lang==='en'?0:1]
        assert.equal(html.includes(line),votes.length===3)
        assert.equal(html.includes('style-tip'),votes.length===3)
      }
    }
  }
})

test('partial style explains low coverage and opposing client trends separately', () => {
  for (const conflict of [false,true]) {
    const v = {source:'codex',code:'SBVD'}
    const votes = [v,v,{source:'claude',code:conflict ? 'SBED' : 'SB?D'}]
    if (!conflict) votes.push({source:'claude',code:'SB?D'})
    const counts = sources(2)
    counts.claude.contributing = counts.claude.selected = votes.length-2
    const data = {status:'style' as const,blocked:false,sources:counts,sessions:votes.length,...aggregateStyle(votes)}
    assert.equal(data.code,'SB?D')
    const html = renderToStaticMarkup(createElement(StyleView,{data,lang:'zh-CN',edit:()=>{}}))
    assert.ok(html.includes('Claude Code · '+(votes.length-2)))
    assert.ok(html.includes('Codex · 2'))
    assert.ok(html.includes(conflict ? '两个工具的记录指向不同方向' : '该维度所需明确票数 · 3'))
    assert.ok(!html.includes('data-role='))
  }
})

test('a split vote with adequate coverage explains the agreement threshold', () => {
  const votes = ['SFED','SFED','SFED','SFVD','SFVD'].map(code => ({source:'codex',code}))
  const data = {status:'style' as const,blocked:false,sources:sources(5),sessions:5,...aggregateStyle(votes)}
  assert.equal(data.code,'SF?D')
  const html = renderToStaticMarkup(createElement(StyleView,{data,lang:'zh-CN',edit:()=>{}}))
  assert.ok(html.includes('两个方向都未达到明确票数的三分之二'))
})

test('style selection keeps one-run consent visible and secondary information collapsed', () => {
  for (const lang of ['en','zh-CN'] as const) {
    const t = words(lang)
    const html = renderToStaticMarkup(createElement(Scope, {
      lang, styleMode:true, request:async () => ({}), advance:() => {},
      initial:{files:[{id:'one',name:'one.jsonl',source:'codex',standard:true,checked:true,bytes:10}]}
    }))
    assert.ok(html.includes(t.sourceHint))
    assert.ok(html.includes(t.makeStyle))
    assert.ok(html.split('<details')[0]!.includes(t.styleConsent))
    assert.ok(html.split('<details')[1]!.includes(t.styleNote))
    assert.ok(!html.includes('<details open'))
    for (const label of [t.developer,t.diagnostics,t.highlights,t.sample,t.save]) assert.ok(!html.includes(label))
  }
})

test('the synthetic test gallery comes from both adapters and covers full and partial styles', async () => {
  const { styleSamples } = await import('../fixtures/style-samples.js')
  const reports = styleSamples()
  assert.deepEqual(reports,styleSamples())
  assert.deepEqual(reports.slice(0,16).map(r=>r.code).sort(),Object.keys(styleNames).sort())
  assert.deepEqual(reports.slice(16).map(r=>r.code),['SF??','S???'])
  for (const r of reports) {
    assert.equal(r.sources.claude.contributing,2)
    assert.equal(r.sources.codex.contributing,3)
    const html = renderToStaticMarkup(createElement(StyleView,{data:r,lang:'en'}))
    assert.ok(html.includes('Synthetic sample'))
    assert.ok(html.includes('data-copy='))
    assert.ok(!html.includes('Adjust files'))
  }
})

test('partial reports show markers only on resolved axes and collapse vote counts', () => {
  const votes = Array.from({length:3},()=>({source:'codex',code:'S???'}))
  const data = {status:'style' as const,blocked:false,sources:sources(3),sessions:3,...aggregateStyle(votes)}
  for (const lang of ['zh-CN','en'] as const) {
    const html = renderToStaticMarkup(createElement(StyleView,{data,lang,edit:()=>{}}))
    assert.equal(html.split(lang === 'en' ? 'Short chapters' : '短篇开场').length,2)
    assert.equal(html.match(/class="track empty"/g)?.length,3)
    assert.equal(html.match(/<i style="left:0%"/g)?.length,1)
    assert.equal(html.match(/data-copy=/g)?.length,1)
    assert.ok(!html.includes('<details open'))
  }
})

test('file subsets are grouped under empty files and stay collapsed even when no sessions contribute', () => {
  for (const n of [0,1]) {
    const counts = sources(n)
    Object.assign(counts.claude,{selected:3,empty:3,outside:1,subagent:2})
    const votes = n ? [{source:'codex',code:'S???'}] : []
    const data = {status:'style' as const,blocked:false,sources:counts,sessions:n,...aggregateStyle(votes)}
    const html = renderToStaticMarkup(createElement(StyleView,{data,lang:'zh-CN',edit:()=>{}}))
    assert.ok(!html.includes('<details open'))
    assert.match(html,/时段内无合格输入 3<small>其中，时段外有候选输入的文件 · 1<\/small><small>其中，仅包含子代理记录的文件 · 2/)
    assert.ok(!html.includes('重复选择 0'))
  }
})

test('the hero excludes controls and markers use directional votes only', () => {
  const votes = ['LFET','LFET','LFET','LFVT','LF??','SF??'].map(code=>({source:'codex',code}))
  const data = {status:'style' as const,blocked:false,sources:sources(6),sessions:6,...aggregateStyle(votes)}
  const html = renderToStaticMarkup(createElement(StyleView,{data,lang:'zh-CN',edit:()=>{}}))
  const hero = html.split('</section>')[0]!
  assert.match(hero,/乐团指挥/)
  assert.doesNotMatch(hero,/参与统计|文件去向|调整文件|仅描述|<button/)
  assert.match(html,/class="track" aria-hidden="true"><i style="left:25%"/)
  assert.match(html,/匀拍 · 3.*变拍 · 1.*未定 · 2/)
  assert.equal(html.match(/data-copy=/g)?.length,2)
  assert.ok(html.indexOf('调整文件或日期') > html.indexOf('下次可以试试'))
})

test('live and standalone portraits use only the matching bundled style artwork', async () => {
  const portraits = { LFET:'data:image/webp;base64,TEZFVA==', SFED:'data:image/webp;base64,U0ZFRA==' }
  for (const code of ['LFET','LFED','LF?T']) {
    const votes = Array.from({length:3},() => ({source:'codex',code}))
    const data = {status:'style' as const,blocked:false,sources:sources(3),sessions:3,...aggregateStyle(votes)}
    for (const live of [true,false]) {
      const body = renderToStaticMarkup(createElement(StyleView,{data,lang:'en',live,portraits}))
      const html = live ? body : await standalone(body,'','en')
      if (!live) assert.match(html,/img-src data:;/)
      assert.equal(html.includes(portraits.LFET),code==='LFET')
      assert.equal(html.includes('data-role="lfet"'),code==='LFET')
      assert.ok(!html.includes(portraits.SFED))
    }
  }
})

test('every resolved style has two unique illustrations and bilingual comic copy', async () => {
  const { artwork, loadPortrait } = await import('../../src/web/artwork.js')
  const { captions, jokes } = await import('../../src/web/shareCopy.js')
  const { readFileSync } = await import('node:fs')
  const assets = new Set<string>()
  assert.deepEqual(Object.keys(artwork).sort(),Object.keys(styleNames).sort())
  assert.deepEqual(await loadPortrait('LF?T'),{})
  for (const code of Object.keys(styleNames) as (keyof typeof styleNames)[]) {
    const id = code.toLowerCase()
    const paths = code === 'LFET' ? ['lfet','conductor'] : ['art/'+id,'art/'+id+'-scene']
    for (const path of paths) {
      const bytes = readFileSync('src/web/'+path+'.webp')
      assert.equal(bytes.toString('ascii',8,12),'WEBP')
      assets.add(bytes.toString('base64'))
    }
    for (const i of [0,1] as const) {
      const [cue,stamp,highlight] = captions[code][i]
      const punch = jokes[code][i][1]
      assert.ok(cue && stamp && highlight && punch.endsWith(highlight) && punch.length > highlight.length,code)
    }
  }
  assert.equal(assets.size,32)
})

test('file checks, dates and insufficient votes give distinct bilingual recovery paths', async t => {
  const { styleReport } = await import('../../src/analysis/style.js')
  const good = fixture(t,'legacy',lines([header('legacy'),legacy(marker)]))
  const bad = fixture(t,'claude-project','{')
  const unknown = fixture(t,'claude-project',lines([{type:'future'}]))
  for (const lang of ['en','zh-CN'] as const) {
    const en = lang === 'en'
    const render = (data: ReturnType<typeof styleReport>) => {
      const html = renderToStaticMarkup(createElement(StyleView,{data,lang,live:true,edit:()=>{}}))
      assert.doesNotMatch(html,/\?\?\?\?|data-role=|预览分享卡|Preview share card|SYNTHETIC_PRIVATE_MARKER|\.jsonl/)
      return html
    }
    const failed = render(styleReport([bad,unknown],run))
    assert.ok(failed.includes(en ? 'No verified sessions' : '没有通过核验的会话'))
    assert.ok(failed.includes(en ? 'Malformed records' : '记录格式异常'))
    assert.ok(failed.includes(en ? 'Unsupported records' : '记录格式暂不支持'))
    const outside = render(styleReport([good,bad],{...run,from:'2026-02-01'}))
    assert.ok(outside.includes(en ? 'No eligible inputs in this window' : '所选时段没有合格输入'))
    assert.match(outside,/Claude Code · 0.*Codex · 0/)
    const low = render(styleReport([good,bad],run))
    assert.ok(low.includes(en ? 'More sessions needed' : '有效会话还不够'))
    assert.ok(low.includes(en ? 'character and share card' : '角色和分享卡'))
    assert.equal(low.match(/class="vote-summary"/g)?.length,4)
    assert.ok(low.includes(en ? 'Directional votes · 1' : '当前明确票数 · 1'))
    assert.ok(low.includes(en ? 'Minimum votes excluding open sessions on this dimension · 3' : '该维度所需明确票数 · 3'))
  }
})

test('review, edit and reconnect preserve client selection without replaying a grant', async t => {
  const claude = [1,2,3,4,5].map(n=>fixture(t,'claude-project','{',n+'.jsonl'))
  const codex = fixture(t,'legacy',lines([header('legacy'),legacy(marker)]))
  let files = claude
  const session = new Session({claude:'',codex:''},async()=>files.map(f=>realpathSync(f.path)),()=>run.asOf)
  t.after(()=>session.clear())
  const find = {action:'find',mode:'style',kind:'files',recursive:false,terminal:false} as const
  const first = await session.handle({...find,source:'claude'})
  const ids = first.files!.slice(1).map(f=>f.id)
  const review = await session.handle({action:'reviewStyle',ids,dates:{period:'all',zone:'UTC',from:'all',through:'2026-02-28'}})
  await session.handle({action:'edit'})
  files = [codex]
  await session.handle({...find,source:'codex'})
  const status = await session.handle({action:'status'})
  assert.equal(status.mode,'style')
  assert.equal(status.grant,undefined)
  assert.equal(status.report,undefined)
  assert.deepEqual(status.files!.filter(f=>f.source==='claude' && f.checked).map(f=>f.id),ids)
  assert.equal(status.files!.filter(f=>f.source==='codex' && f.checked).length,1)
  await assert.rejects(session.handle({action:'startStyle',grant:review.grant!}))
  await session.handle({action:'home'})
  assert.deepEqual(await session.handle({action:'status'}),{files:[]})
})

test('diagnostics are collapsed, localized and contain only fixed categories', async t => {
  const { styleReport } = await import('../../src/analysis/style.js')
  const file = fixture(t,'legacy',lines([header('legacy'),legacy(marker),
    {type:'event_msg',timestamp:'2026-01-10T11:00:00Z',payload:{type:marker}}]))
  const data = styleReport([file],run)
  for (const lang of ['en','zh-CN'] as const) {
    const html = renderToStaticMarkup(createElement(StyleView,{data,lang}))
    assert.ok(html.includes('<details><summary>Codex · '))
    assert.ok(html.includes(lang === 'en' ? 'Event payload issues · 1' : '事件载荷异常 · 1'))
    assert.ok(html.includes(lang === 'en' ? 'Files · 1　Eligible inputs · 1' : '文件 · 1　合格输入 · 1'))
    assert.ok(!html.includes(marker))
  }
})

test('Claude metadata and open input distribution explanations are bilingual and anonymous', async t => {
  const { styleReport } = await import('../../src/analysis/style.js')
  const { project, thread } = await import('../fixtures/sessions.js')
  const file = fixture(t,'claude-project',lines([
    {type:'api-request-route',sessionId:thread,provider:marker,credential:marker},
    ...[1,2,3].map(n=>project(n,marker))
  ]))
  const data = styleReport([file],run)
  for (const lang of ['en','zh-CN'] as const) {
    const html = renderToStaticMarkup(createElement(StyleView,{data,lang}))
    assert.ok(html.includes(lang === 'en' ? 'Request routing metadata · 1' : '请求路由元数据 · 1'))
    assert.ok(html.includes(lang === 'en' ? 'below 2× in either direction · 1' : '双向长度比均不足两倍 · 1'))
    assert.ok(!html.includes(marker) && !html.includes(thread))
  }
})

test('changed files offer a localized review without exposing identities or sharing a partial result', () => {
  const data = {status:'style' as const,blocked:true,changed:true,changedCount:2,sessions:0,
    sources:sources(0),...aggregateStyle([])}
  for (const lang of ['en','zh-CN'] as const) {
    const html = renderToStaticMarkup(createElement(StyleView,{data,lang,edit:()=>{},rescan:()=>{},live:true}))
    assert.ok(html.includes(lang === 'en' ? 'Files changed since selection · 2' : '有 2 个会话文件在选择后发生了变化'))
    assert.equal(html.match(/<button\b/g)?.length, 1)
    assert.ok(html.includes(lang === 'en' ? 'Recheck files' : '重新检查文件'))
    assert.ok(!html.includes('share-preview'))
  }
})

test('preview and state risk counters render anonymously in both languages', async t => {
  const { styleReport } = await import('../../src/analysis/style.js')
  const { project, thread, id } = await import('../fixtures/sessions.js')
  const file = fixture(t,'claude-project',lines([project(1,marker),
    {type:'last-prompt',sessionId:thread,leafUuid:id(1),explicit:true,rewound:true},
    {type:marker,sessionId:thread,[marker]:{content:marker}}]))
  const data = styleReport([file],run)
  for (const lang of ['en','zh-CN'] as const) {
    const html = renderToStaticMarkup(createElement(StyleView,{data,lang}))
    assert.ok(html.includes(lang === 'en' ? 'rewind requested · 1' : '含回退指令 · 1'))
    assert.ok(html.includes(lang === 'en' ? 'Unknown state · dialogue or tool signals' : '未知状态 · 含对话或工具信号'))
    assert.ok(!html.includes(marker) && !html.includes(thread) && !html.includes(id(1)))
  }
})

test('one split axis shows equal alternatives without unlocking sharing', () => {
  const votes = ['LFET','LFET','LFET','LFET','LFVT','LFVT','LFVT','LFVT','LFVT','LF?T','LF?T']
    .map(code => ({source:'codex',code}))
  const data = {status:'style' as const,blocked:false,sources:sources(11),sessions:11,...aggregateStyle(votes)}
  const portraits = {LFET:'even.webp',LFVT:'varied.webp'}
  for (const lang of ['en','zh-CN'] as const) {
    const html = renderToStaticMarkup(createElement(StyleView,{data,lang,live:true,edit:()=>{},portraits}))
    assert.match(html,/LF\?T/)
    assert.match(html,/class="style-pair"/)
    for (const role of ['LFET','LFVT'] as const) {
      assert.ok(html.includes(styleNames[role][lang === 'en' ? 0 : 1]))
      assert.ok(html.includes(portraits[role]))
    }
    assert.doesNotMatch(html,/预览分享卡|Preview share card/)
  }
})

test('candidate pairs require coverage, one split and no source conflict', () => {
  const render = (codes:string[],mixed=false,blocked=false) => {
    const votes = codes.map((code,i)=>({source:mixed && i >= 2 ? 'claude' : 'codex',code}))
    const data = {status:'style' as const,blocked,sources:sources(codes.length),sessions:codes.length,...aggregateStyle(votes)}
    return renderToStaticMarkup(createElement(StyleView,{data,lang:'en',live:true,edit:()=>{}}))
  }
  for (const other of ['SFET','LBET','LFVT','LFED']) {
    const split = ['LFET','LFET',other,other]
    assert.match(render(split),/class="style-pair"/)
    assert.doesNotMatch(render(split,true),/style-pair/)
    assert.doesNotMatch(render(split,false,true),/style-pair/)
    assert.doesNotMatch(render(['LFET','LFET',other]),/style-pair/)
  }
  assert.doesNotMatch(render(['LFET','LFVT','LF?T','LF?T']),/style-pair/)
  assert.doesNotMatch(render(['LFET','LFET','LBVT','LBVT']),/style-pair/)
})
