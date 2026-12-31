import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { Highlight, HighlightsReport } from '../../src/highlights/index.js'
import { Highlights } from '../../src/web/Highlights.js'
import { Scope } from '../../src/web/Scope.js'
import { reelWords, story } from '../../src/web/highlightCopy.js'
import { words } from '../../src/web/words.js'
import { marker } from '../fixtures/sessions.js'

const examples: Highlight[] = [
  {kind:'catch',count:17}, {kind:'solo'}, {kind:'stairs'}, {kind:'extra',outer:1,middle:3}, {kind:'interlude',outer:50000,middle:1},
  {kind:'balance'}, {kind:'reverse',count:8}, {kind:'middle'}, {kind:'bookmark'}, {kind:'landing'}, {kind:'mirror'}, {kind:'tie'},
  {kind:'cut',trace:'UCUR'}, {kind:'run',trace:'UUUA'}, {kind:'rally',trace:'UAUAUAUA'},
  {kind:'peak',counts:[0,6,1]}, {kind:'dip',counts:[7,0,9]}, {kind:'burst',count:50000},
  {kind:'reprise',pattern:[0,1,2],peak:13}
]
for (const lang of ['en','zh-CN'] as const) {
  test('separate consent and bounded highlight views in '+lang, () => {
    const w = words(lang), t = reelWords[lang]
    for (const highlights of [true,false]) {
      const html = renderToStaticMarkup(createElement(Scope,{lang,highlights,
        initial:{files:[{source:'claude',id:'1',name:'fixture.jsonl',standard:true,bytes:10,checked:true}]},
        request:async () => ({}),advance:() => {}}))
      assert.equal(html.includes(w.highlightConsent),highlights)
      assert.equal(html.includes(w.consent),!highlights)
      assert.ok(html.includes(highlights ? w.makeHighlights : w.run))
    }
    const render = (data: HighlightsReport) =>
      renderToStaticMarkup(createElement(Highlights,{data,lang,edit:() => {}}))
    for (const card of examples) {
      const html = render({status:'highlights',state:'complete',cards:[card],more:[]})
      assert.equal(story(card,lang==='en').length,5)
      assert.ok(html.includes(t.evidence) && html.includes(t.note) && html.length < 4000)
      assert.ok(!html.includes(marker) && !html.includes(w.save))
      assert.doesNotMatch(html,/undefined|NaN|data-copy|download/)
    }
    for (const quietReason of ['withheld','noInputs','noMatch'] as const) {
      const html = render({status:'highlights',state:'partial',gap:'both',cards:[],more:[],quietReason})
      assert.ok(html.includes(t.both) && html.includes(t[quietReason]) && !html.includes(t.none))
    }
    for (const state of ['empty','incomplete','limit','partial','complete'] as const) {
      const html = render({status:'highlights',state,cards:[],more:[]})
      assert.equal(html.includes(t.quiet),state === 'complete')
      assert.ok(!html.includes(t.more))
      assert.ok(html.includes(state === 'complete' ? t.quiet : state === 'partial' ? t.none : t[state]))
    }
  })
}

test('burst punchlines track exact beats in both languages', () => {
  for (const en of [true,false]) {
    const lines = (count: number) => story({kind:'burst',count},en)
    assert.equal(lines(7)[0],lines(10)[0])
    assert.notEqual(lines(8)[0],lines(7)[0])
    assert.notEqual(lines(11)[0],lines(10)[0])
    assert.ok(lines(13)[3]!.includes('3'))
    for (const n of [7,8,9,10,11,13]) assert.ok(lines(n)[4]!.includes(String(n)))
  }
})
