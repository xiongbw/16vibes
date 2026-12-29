import test from 'node:test'
import assert from 'node:assert/strict'
import { appendFileSync } from 'node:fs'
import { highlights } from '../../src/highlights/index.js'
import { at, block, event, fixture, header, id, legacy, lines, marker, page, project, run, thread, view } from '../fixtures/sessions.js'

const input = (n: number) => project(n, marker)
const reply = (n: number) => project(n, marker, 'assistant')
const streak = [input(1),input(2),input(3),reply(4)]
const dialogue = [header('legacy'),legacy('a'),view(marker,2,'assistant'),legacy('b',3)]
function beats(counts: number[]) {
  const rows = [input(1)]
  for (const n of counts) {
    for (let i = 0; i < n; i++) {
      const key = id(rows.length)
      rows.push(project(rows.length+1,[{ type:'tool_use', name:'Read', id:key, input:{} }],'assistant'))
      rows.push(project(rows.length+1,[{ type:'tool_result', tool_use_id:key, content:marker }]))
    }
    rows.push(reply(rows.length+1))
    rows.push(input(rows.length+1))
  }
  return rows
}

test('highlights isolate damaged copies in either order and discard interrupted or changing runs', t => {
  const a = fixture(t,'claude-project',lines(streak,true))
  const b = fixture(t,'legacy',lines(dialogue))
  const damaged = fixture(t,'claude-project',lines([...streak,'{']))
  const clean = highlights([a,b],run)
  assert.deepEqual(clean,{ status:'highlights', state:'complete', cards:[{kind:'middle'},{kind:'run',trace:'UUUA'}],more:[] })
  for (const files of [[a,b,damaged],[damaged,b,a]]) {
    assert.deepEqual(highlights(files,run),{ status:'highlights',state:'partial',gap:'both',cards:[{kind:'middle'}],more:[] })
  }
  assert.equal(highlights([a,b],{...run,from:'2026-02-01'}).state,'empty')
  assert.equal(highlights([a,b],{...run,limits:{readBytes:1}}).state,'limit')
  const changed = highlights([a,b],run,p => {
    if (p.stage === 'verifying' && p.file === 1) appendFileSync(a.path,'{}\n')
  })
  assert.deepEqual(changed,{ status:'highlights',state:'incomplete',cards:[],more:[] })
})

test('short messages use trimmed code points and never cross gaps or the decode cap', t => {
  const cases = [
    ['a',marker,'b','middle'], [marker,'b',marker,'bookmark'], [marker,marker+'a','b','landing'],
    ['😀'.repeat(10),' aaaaaaaaaa ','12345','tie'], ['a'.repeat(6), 'b'.repeat(13),'c'.repeat(6),'mirror'],
    ['a','b'.repeat(4097),'c',undefined], [' ','a'.repeat(80),'c',undefined]
  ] as const
  for (const [a,b,c,kind] of cases) {
    const rows = [header('legacy'),legacy(a),view(b,2,'assistant'),legacy(c,3)]
    const selected = fixture(t,'legacy',lines(rows))
    assert.deepEqual(highlights([selected],run).cards,kind ? [{kind}] : [])
  }
  const broken = fixture(t,'legacy',lines([...dialogue.slice(0,-1),legacy('c',4)]))
  assert.deepEqual(highlights([broken],run).cards,[])
  const disconnected = fixture(t,'claude-project',lines([...streak.slice(0,3),project(4,marker,'assistant',1)]))
  assert.deepEqual(highlights([disconnected],run).cards,[])
})

test('one winner per history, diverse sets and no repeated kinds across groups', t => {
  const files = [[0,1,6,1,0,1],[4,0,5],[0,6,0],[4],[0,0,0,0]].map((counts,i) =>
    fixture(t,'claude-project',lines(beats(counts)).replaceAll(thread,id(900+i))))
  const result = highlights(files,run)
  assert.deepEqual(result.cards,[{kind:'reprise',pattern:[0,1],peak:6},{kind:'rally',trace:'UAUAUAUA'},{kind:'dip',counts:[4,0,5]}])
  assert.deepEqual(result.more,[{kind:'peak',counts:[0,6,0]},{kind:'burst',count:4}])
  assert.deepEqual(highlights(files.reverse(),run),result)
})

test('a newer day refreshes a repeated motif without duplicating its slot', t => {
  const burst = (count: number, day: string, key: number) => fixture(t, 'claude-project',
    lines(beats([count])).replaceAll(thread,id(key)).replaceAll('2026-01-10',day))
  const old = burst(12,'2026-01-10',800)
  const recent = burst(5,'2026-01-11',801)
  const sameDay = burst(4,'2026-01-11',802)
  const files = [old,recent,sameDay]
  const result = highlights(files,run)
  assert.deepEqual(result.cards,[{ kind:'burst', count:5 }])
  assert.deepEqual(result.more,[])
  assert.deepEqual(highlights(files.toReversed(),run),result)
  assert.deepEqual(highlights(files,{...run,through:'2026-01-10'}).cards,[{ kind:'burst', count:12 }])
})

test('Codex accounting preserves interval totals but not adjacency or disputed turns', t => {
  for (const format of ['legacy','paginated'] as const) {
    const inputAt = (n: number) => format === 'legacy' ? legacy('a',n) : page([block('a')],n)
    const build = (mode: string) => {
      const rows: unknown[] = [header(format),inputAt(1),view('b',2,'assistant'),inputAt(3)]
      for (let i = 0; i < 5; i++) {
        const call_id = id(100+i)
        for (const type of ['function_call','function_call_output']) {
          rows.push({ type:'response_item', timestamp:at, ordinal:rows.length, payload:{ type, call_id } })
        }
        const turn = mode === 'same' ? id(3) : mode === 'other' ? id(90) : undefined
        rows.push(event({ type:'token_count', turn_id:turn, info:{} },rows.length))
      }
      rows.push(view('b',rows.length,'assistant'),inputAt(rows.length+1))
      if (mode === 'gap') rows.splice(6,1)
      if (mode === 'short') return rows
      rows.push(view('b',rows.length,'assistant'),inputAt(rows.length+1))
      return rows
    }
    const cards = (mode: string) => highlights([fixture(t,format,lines(build(mode)))],run).cards
    const peak = [{ kind:'peak', counts:[0,5,0] }]
    assert.deepEqual(cards('plain'),peak)
    assert.deepEqual(cards('same'),format === 'paginated' ? peak : [])
    for (const mode of ['other','short','gap']) assert.deepEqual(cards(mode),[])
    const spaced = [header(format),inputAt(1),event({type:'token_count'},2),view(marker,3,'assistant'),inputAt(4)]
    assert.deepEqual(highlights([fixture(t,format,lines(spaced))],run).cards,[])
  }
})
