import test from 'node:test'
import assert from 'node:assert/strict'
import { styleReport } from '../../src/analysis/style.js'
import { aggregateStyle, sessionStyle } from '../../src/scoring/style.js'
import { fixture, profiles, at, id, thread, header, legacy, page, block, project, view, lines, marker, run } from '../fixtures/sessions.js'

test('style resolves all combinations from verified records in each format', t => {
  for (const format of profiles) for (const a of 'SL') for (const b of 'FB')
    for (const c of 'EV') for (const d of 'DT') {
      const cc = format === 'claude-project'
      const rows: unknown[] = cc ? [] : [header(format)]
      const next = () => rows.length + (cc ? 1 : 0)
      for (let i=0; i<(a === 'S' ? 4 : 10); i++) {
        const text = '字'.repeat(!i ? b === 'F' ? 120 : 4 : c === 'V' && i%2 === 0 ? 48 : 12)
        rows.push(cc ? project(next(),text) : format === 'legacy' ? legacy(text,next()) : page([block(text)],next()))
        if (d === 'T') {
          const key = id(100+i)
          if (cc) {
            rows.push(project(next(),[{type:'tool_use',name:'Read',id:key,input:{}}],'assistant'))
            rows.push(project(next(),[{type:'tool_result',tool_use_id:key,content:marker}]))
          } else for (const type of ['function_call','function_call_output'])
            rows.push({type:'response_item',timestamp:at,ordinal:next(),payload:{type,call_id:key}})
        }
        rows.push(cc ? project(next(),marker,'assistant') : view(marker,next(),'assistant'))
      }
      const files = [201,202].map(n => fixture(t,format,lines(rows).replaceAll(thread,id(n)),id(n)+'.jsonl'))
      const result = styleReport(files,run)
      assert.equal(result.code,a+b+c+d,format+' '+JSON.stringify(result))
      assert.ok(!JSON.stringify(result).includes(marker))
      assert.deepEqual(styleReport(files.reverse(),run),result)
    }
})

test('style leaves ambiguous lengths, missing calls and weak majorities open', () => {
  assert.equal(sessionStyle([10,10,20,10,20],1),'????')
  assert.equal(sessionStyle([80,10,10,10]),'SFE?')
  assert.equal(sessionStyle([80,undefined,10,10],0),'S??D')
  assert.equal(sessionStyle([undefined,10,10,10],4),'S?ET')
  const v = { source:'codex', code:'SFED' }
  assert.equal(aggregateStyle([v]).code,'????')
  const result = aggregateStyle([v,v,{ source:'claude',code:'LFED' }])
  assert.equal(result.code,'?FED')
  assert.equal(result.axes[0]?.conflict,true)
})

test('style discards interrupted runs, duplicate votes and out-of-window inputs', t => {
  const file = fixture(t,'legacy',lines([header('legacy'),legacy(marker)]))
  assert.equal(styleReport([file,file],run).sessions,1)
  assert.equal(styleReport([file],{...run,from:'2026-02-01'}).sessions,0)
  assert.equal(styleReport([file],{...run,limits:{readBytes:1}}).blocked,true)
})

test('opaque searches cannot establish a dialogue-only session', t => {
  const rows = [header('legacy'),legacy('a'.repeat(90)),legacy('x',2),legacy('y',3),legacy('z',4),
    { type:'response_item',timestamp:at,ordinal:5,payload:{type:'web_search_call'} }]
  const files = [201,202].map(n => fixture(t,'legacy',lines(rows).replaceAll(thread,id(n)),id(n)+'.jsonl'))
  assert.equal(styleReport(files,run).code,'SFE?')
})
