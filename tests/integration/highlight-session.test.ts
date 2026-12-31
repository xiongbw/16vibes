import test from 'node:test'
import assert from 'node:assert/strict'
import { realpathSync } from 'node:fs'
import { Session } from '../../src/local/session.js'
import { fixture, header, legacy, lines, marker, run, view } from '../fixtures/sessions.js'

const dialogue = [header('legacy'),legacy('a'),view(marker,2,'assistant'),legacy('b',3)]

test('highlight grants cannot be exchanged, replayed or reused after cancellation', async t => {
  const f = fixture(t,'legacy',lines(dialogue),marker+'.jsonl')
  const session = new Session({ claude:'', codex:'' },async () => [realpathSync(f.path)],() => run.asOf)
  t.after(() => session.clear())
  const list = await session.handle({action:'find',kind:'files',source:'codex',recursive:false,terminal:false})
  const review = async (action: 'review' | 'reviewHighlights') => {
    const r = await session.handle({action,ids:[list.files![0]!.id],
      dates:{period:'all',zone:'UTC',from:'all',through:'2026-02-28'}})
    assert.ok(r.grant)
    return r.grant
  }
  for (const [a,b,c] of [['review','startHighlights','start'],['reviewHighlights','start','startHighlights']] as const) {
    const grant = await review(a)
    await assert.rejects(session.handle({action:b,grant}))
    await assert.rejects(session.handle({action:c,grant}))
  }
  for (const cancel of [true,false]) {
    const grant = await review('reviewHighlights')
    const start = {action:'startHighlights',grant} as const
    assert.ok((await session.handle(start)).progress)
    if (cancel) await session.handle({action:'cancel'})
    let result = await session.handle({action:'status'})
    for (let i=0; result.progress && i<300; i++) {
      await new Promise(resolve => setTimeout(resolve,10))
      result = await session.handle({action:'status'})
    }
    if (cancel) assert.ok(result.files && !result.report)
    else assert.deepEqual(result,{report:{status:'highlights',state:'complete',cards:[{kind:'middle'}],more:[]}})
    await session.handle({action:'edit'})
    await assert.rejects(session.handle(start))
  }
})
