import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { Card } from '../../src/highlights/cards.js'
import type { HighlightsReport } from '../../src/highlights/index.js'
import { Highlights } from '../../src/web/Highlights.js'
import { Scope } from '../../src/web/Scope.js'
import { reelWords, story } from '../../src/web/highlightCopy.js'
import { words } from '../../src/web/words.js'
import { marker } from '../fixtures/sessions.js'

const examples: Card[] = [
  {kind:'middle'}, {kind:'bookmark'}, {kind:'landing'}, {kind:'mirror'}, {kind:'tie'},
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
    for (const state of ['empty','incomplete','limit','partial','complete'] as const) {
      const html = render({status:'highlights',state,cards:[],more:[]})
      assert.equal(html.includes(t.quiet),state === 'complete')
      assert.ok(!html.includes(t.more))
      assert.ok(html.includes(state === 'complete' ? t.quiet : state === 'partial' ? t.none : t[state]))
    }
  })
}
