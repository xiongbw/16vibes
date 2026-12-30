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
      const files = [201,202,203].map(n => fixture(t,format,lines(rows).replaceAll(thread,id(n)),id(n)+'.jsonl'))
      const result = styleReport(files,run)
      assert.equal(result.code,a+b+c+d,format+' '+JSON.stringify(result))
      assert.ok(!JSON.stringify(result).includes(marker))
      assert.deepEqual(styleReport(files.reverse(),run),result)
    }
})

test('style leaves ambiguous lengths, missing calls and insufficient support open', () => {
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
  const files = [201,202,203].map(n => fixture(t,'legacy',lines(rows).replaceAll(thread,id(n)),id(n)+'.jsonl'))
  assert.equal(styleReport(files,run).code,'SFE?')
})

test('style accounts for every selected file by client without changing votes', t => {
  const a = fixture(t,'legacy',lines([header('legacy'),legacy(marker)]))
  const b = fixture(t,'claude-project',lines([project(1,marker)]))
  const files = [a,b,a]
  const result = styleReport(files,run)
  assert.deepEqual(result.sources,{
    claude:{selected:1,contributing:1,duplicate:0,empty:0,withheld:0,outside:0,subagent:0,damaged:0,unsupported:0,unidentified:0,versions:0,uncertain:0,single:1},
    codex:{selected:2,contributing:1,duplicate:1,empty:0,withheld:0,outside:0,subagent:0,damaged:0,unsupported:0,unidentified:0,versions:0,uncertain:0,single:1}
  })
  assert.equal(result.axes[0]?.left,2)
  assert.equal(result.code,'????')
  const outside = styleReport(files,{...run,from:'2026-02-01'})
  assert.equal(outside.sources.claude.empty,1)
  assert.equal(outside.sources.codex.empty,1)
  assert.equal(outside.sessions,0)
  assert.equal(outside.sources.claude.outside,1)
  assert.equal(outside.sources.codex.outside,1)
  assert.equal(outside.sources.codex.single,0)
  const damaged = fixture(t,'legacy',lines([header('legacy'),legacy(marker)])+'{')
  const partial = styleReport([b,damaged],run)
  assert.equal(partial.sources.codex.withheld,1)
  assert.equal(partial.sources.claude.contributing,1)
  assert.equal(styleReport(files,{...run,limits:{readBytes:1}}).sources.codex.selected,0)
})

test('style checks coverage and agreement independently in both directions', () => {
  for (const [a,b] of [['SFED','LBVT'],['LBVT','SFED']] as const) {
    const score = (yes:number,no:number,open:number) => {
      const codes = [...Array(yes).fill(a),...Array(no).fill(b),...Array(open).fill('????')]
      return aggregateStyle(codes.map(code => ({source:'codex',code}))).code
    }
    assert.equal(score(2,0,0),'????')
    assert.equal(score(2,1,3),a)
    assert.equal(score(2,1,4),'????')
    assert.equal(score(3,1,2),a)
    assert.equal(score(3,2,0),'????')
    assert.equal(score(4,2,0),a)
    assert.equal(score(0,0,0),'????')
  }
})

test('Claude queue and last-prompt metadata never vote or disqualify valid dialogue', t => {
  const queue = {type:'queue-operation',operation:'enqueue',sessionId:thread,timestamp:at,content:marker}
  const last = {type:'last-prompt',sessionId:thread,lastPrompt:marker}
  const dialogue = [project(1,'abcdefghijklmnop'),project(2,'ab'),project(3,'cd'),project(4,'ef')]
  const rows = [queue,{...queue,operation:'dequeue'},...dialogue,last,last]
  const files = [201,202,203].map(n => fixture(t,'claude-project',lines(rows).replaceAll(thread,id(n)),id(n)+'.jsonl'))
  const report = styleReport(files,run)
  assert.equal(report.code,'SFED')
  assert.equal(report.sessions,3)
  assert.ok(!JSON.stringify(report).includes(marker))
  assert.equal(styleReport(files,{...run,from:'2026-02-01'}).sources.claude.empty,3)
  for (const bad of [{...queue,sessionId:id(22)}, {...queue,operation:'future'}, {...last,message:{}},
    {...last,lastPrompt:1}, {...queue,content:[]}, {...last,uuid:id(33)}]) {
    const f = fixture(t,'claude-project',lines([bad,...dialogue]))
    assert.equal(styleReport([f],run).sources.claude.withheld,1)
  }
})

test('subagent-only files explain empty coverage without casting votes', t => {
  const h = header('paginated')
  const file = fixture(t,'paginated',lines([{...h,payload:{...h.payload,agent_role:'helper'}},page([block(marker)])]))
  const result = styleReport([file],run)
  assert.equal(result.sources.codex.subagent,1)
  assert.equal(result.sources.codex.empty,1)
  assert.equal(result.sessions,0)
})

test('opaque Codex tool activity cannot vote as dialogue or create a matched pair', t => {
  for (const type of ['McpToolCall','CommandExecution','FileChange','ImageView','Plan']) {
    const rows = [header('paginated'), ...['详细描述这次任务','继续','确认','结束'].map((s,i) => page([block(s)],i+1)),
      {type:'event_msg',timestamp:at,ordinal:5,payload:{type:'item_completed',thread_id:thread,
        turn_id:id(4),item:{type,id:id(50)}}}]
    const files = [201,202,203].map(n => fixture(t,'paginated',lines(rows).replaceAll(thread,id(n)),id(n)+'.jsonl'))
    const report = styleReport(files,run)
    assert.equal(report.code,type === 'Plan' ? 'SFED' : 'SFE?',type)
    assert.equal(report.axes[3]?.right,0)
  }
})

test('mixed clients agree at Unicode and ratio boundaries regardless of file order or duplicates', t => {
  const inputs = ['  🧭🧭🧭🧭🧭🧭  ','继续','再试试','可以了']
  const files = profiles.map((format,i) => {
    const rows = inputs.map((s,j) => format === 'claude-project' ? project(j+1,s) :
      format === 'legacy' ? legacy(s,j+1) : page([block(s)],j+1))
    const data = format === 'claude-project' ? rows : [header(format),...rows]
    return fixture(t,format,lines(data).replaceAll(thread,id(400+i)),id(400+i)+'.jsonl')
  })
  const report = styleReport(files,run)
  assert.equal(report.code,'SFED')
  assert.equal(report.sources.claude.contributing,1)
  assert.equal(report.sources.codex.contributing,2)
  for (const axis of report.axes) assert.equal(axis.left,3)
  for (const first of files) {
    const others = files.filter(f => f !== first)
    for (const order of [[first,...others],[first,...others.reverse()]]) {
      assert.deepEqual(styleReport(order,run),report)
      const repeat = styleReport([...order,first],run)
      assert.deepEqual(repeat.axes,report.axes)
      assert.equal(repeat.sessions,3)
      assert.equal(repeat.sources[first.source].duplicate,1)
    }
  }
})

test('Claude server-side tool blocks cannot establish a dialogue-only session', t => {
  for (const type of ['server_tool_use','web_search_tool_result','web_fetch_tool_result','thinking']) {
    const block = type === 'thinking' ? {type,thinking:marker} : type === 'server_tool_use'
      ? {type,id:id(50),name:'web_search',input:{}} : {type,tool_use_id:id(50),content:[]}
    const rows = [project(1,'long opening'),project(2,'ok'),project(3,'ok'),project(4,'ok'),
      project(5,[block],'assistant')]
    const files = [201,202,203].map(n => fixture(t,'claude-project',lines(rows).replaceAll(thread,id(n)),id(n)+'.jsonl'))
    assert.equal(styleReport(files,run).code,type === 'thinking' ? 'SFED' : 'SFE?',type)
  }
})

test('five Claude selections keep the same coverage when Codex joins or order changes', t => {
  const good = [501,502,503].map(n => fixture(t,'claude-project',
    lines([project(1,marker),project(2,'ok'),project(3,'ok'),project(4,'ok')]).replaceAll(thread,id(n)),id(n)+'.jsonl'))
  const files = [...good,fixture(t,'claude-project','{'),fixture(t,'claude-project',lines([{type:'future'}]))]
  const codex = fixture(t,'legacy',lines([header('legacy'),legacy(marker)]))
  const alone = styleReport(files,run)
  const mixed = styleReport([codex,...files],run)
  assert.deepEqual(mixed.sources.claude,alone.sources.claude)
  assert.deepEqual(styleReport([...files].reverse().concat(codex),run),mixed)
  assert.equal(alone.sources.claude.withheld,2)
  assert.equal(alone.sessions,3)
  assert.equal(mixed.sessions,4)
  assert.equal(mixed.code,'SFED')
  assert.equal(alone.code,mixed.code)
  for (const c of Object.values(mixed.sources))
    assert.equal(c.selected,c.withheld+c.empty+c.duplicate+c.contributing)
})

test('structural hints only veto related histories, even when the copy has no valid header', t => {
  const a = fixture(t,'claude-project',lines([project(1,marker)]))
  const b = fixture(t,'claude-project',lines([project(1,marker)]).replaceAll(thread,id(802)))
  for (const bad of [
    fixture(t,'claude-project',lines([{type:'user',sessionId:thread}])),
    fixture(t,'claude-project','{',thread+'.jsonl'),
    fixture(t,'claude-project',lines([project(1,marker)])+'{'),
    fixture(t,'claude-project',lines([project(1,marker)]))
  ]) {
    const r = styleReport([a,b,bad],run)
    assert.equal(r.sessions,1)
    assert.equal(r.sources.claude.withheld,2)
    assert.deepEqual(styleReport([bad,b,a],run),r)
    assert.ok(!JSON.stringify(r).includes(thread))
  }
  const valid = fixture(t,'legacy',lines([header('legacy'),legacy(marker)]))
  const copy = fixture(t,'legacy','{','rollout-2026-01-10T11-00-00-'+thread+'.jsonl')
  const result = styleReport([copy,valid,a],run)
  assert.equal(result.sources.codex.withheld,2)
  assert.equal(result.sources.claude.contributing,1)
})

test('Windows CRLF and a single initial UTF-8 BOM preserve votes and verified offsets', t => {
  for (const format of profiles) {
    const body = ['a'.repeat(80),'ok','ok','ok'].map((s,i)=>format==='claude-project' ?
      project(i+1,s) : format==='legacy' ? legacy(s,i+1) : page([block(s)],i+1))
    const data = lines(format==='claude-project' ? body : [header(format),...body]).replaceAll('\n','\r\n')
    const files = [501,502,503].map(n=>fixture(t,format,'\uFEFF'+data.replaceAll(thread,id(n)),id(n)+'.jsonl'))
    assert.equal(styleReport(files,run).code,'SFED')
    const broken = fixture(t,format,data.replace('\n','\n\uFEFF'))
    assert.equal(styleReport([broken],run).sources[broken.source].damaged,1)
  }
})
