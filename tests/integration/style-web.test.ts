import assert from 'node:assert/strict'
import test from 'node:test'
import { realpathSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Session } from '../../src/local/session.js'
import { aggregateStyle } from '../../src/scoring/style.js'
import { StyleView } from '../../src/web/StyleView.js'
import { styleLines, styleNames } from '../../src/web/styleCopy.js'
import { fixture, header, legacy, lines, marker, run } from '../fixtures/sessions.js'

function sources(n: number) {
  const empty = {selected:0,contributing:0,duplicate:0,empty:0,withheld:0,outside:0,subagent:0,single:0}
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
  assert.deepEqual(result,{report:{status:'style',blocked:false,sessions:1,sources:{...sources(1),codex:{...sources(1).codex,single:1}},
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
        const html = renderToStaticMarkup(createElement(StyleView,{data,lang,edit:()=>{}}))
        assert.equal(html.includes(name[lang==='en'?0:1]),votes.length===3)
        assert.equal(html.includes('data-role='),votes.length===3)
        assert.ok(html.includes(data.code))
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

test('the browser gallery comes from both adapters and covers full and partial styles', async () => {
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
    assert.ok(!html.includes('<button'))
  }
})
