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

test('style retains verified inputs around auxiliary envelopes and large tool results', t => {
  const samples = [
    fixture(t,'claude-project',lines([project(1,marker),{type:'file-history-snapshot',messageId:id(1),snapshot:{},isSnapshotUpdate:false}])),
    fixture(t,'legacy',lines([header('legacy'),legacy(marker),{type:'event_msg',timestamp:at,ordinal:2,payload:{type:'agent_reasoning',text:marker}}])),
    fixture(t,'legacy',lines([header('legacy'),legacy(marker),{type:'response_item',timestamp:at,ordinal:2,payload:{type:'function_call_output',call_id:id(9),output:'x'.repeat(5*1024**2)}}]))
  ]
  assert.deepEqual(samples.map(file => styleReport([file],run).sessions),[1,1,1])
})

test('structural diagnostics never echo unknown labels and distinguish blocked inputs from unknown blocks', t => {
  const a = fixture(t,'claude-project',lines([project(1,marker),{type:marker}, {type:'user',message:marker}]))
  const b = fixture(t,'claude-project',lines([project(1,marker),project(2,[{type:marker}],'assistant')])
    .replaceAll(thread,id(55)),id(55)+'.jsonl')
  const report = styleReport([a,b],run)
  const d = report.diagnostics!.claude
  assert.deepEqual([d.unknownEvent,d.unlinked,d.invalidShape,d.user,d.unknownBlock,d.otherBlock],[1,1,1,1,1,1])
  assert.deepEqual([d.candidates,d.eligible,d.used,report.sessions],[2,2,1,1])
  assert.ok(!JSON.stringify(report).includes(marker))
  assert.equal(styleReport([a,b],{...run,limits:{readBytes:1}}).diagnostics,undefined)
})

test('only detached auxiliary defects are isolated and thread conflicts still veto', t => {
  const snapshot = {type:'file-history-snapshot',snapshot:null,sessionId:thread}
  const cc = (extra:object) => fixture(t,'claude-project',lines([extra,project(1,marker)]))
  const clean = styleReport([cc(snapshot)],run)
  assert.equal(clean.diagnostics!.claude.isolated,1)
  assert.equal(clean.sessions,1)
  for (const change of [{uuid:id(2)},{sessionId:id(3)},{message:{}},{parentUuid:null}])
    assert.equal(styleReport([cc({...snapshot,...change})],run).sessions,0)
  const sub = fixture(t,'claude-project',lines([snapshot,{...project(1,marker),isSidechain:true}]))
  assert.equal(styleReport([sub],run).sources.claude.subagent,1)
  const codex = (change:object) => fixture(t,'legacy',lines([header('legacy'),legacy(marker),
    {type:'event_msg',timestamp:at,ordinal:2,payload:{type:'agent_reasoning',...change}}]))
  assert.equal(styleReport([codex({text:1})],run).diagnostics!.codex.isolated,1)
  for (const change of [{thread_id:id(8)},{turn_id:1},{type:marker},{type:'thread_rolled_back',num_turns:1}])
    assert.equal(styleReport([codex(change)],run).sessions,0)
})

test('tool abstentions partition open votes and only count contributing histories', t => {
  const inputs = [1,2,3,4].map(i => legacy(marker,i))
  const call = (type:string,ordinal=5) => ({type:'response_item',timestamp:at,ordinal,payload:{type,call_id:id(3)}})
  const files = [[inputs[0]], [...inputs,call('web_search_call')], [...inputs,call('function_call')],
    [...inputs,call('function_call'),call('function_call_output',6)],inputs,[...inputs,call(marker)]]
    .map((rows,i) => fixture(t,'legacy',lines([header('legacy'),...rows]).replaceAll(thread,id(20+i)),id(20+i)+'.jsonl'))
  const report = styleReport(files,run)
  const d = report.diagnostics!.codex
  assert.deepEqual([d.short,d.opaque,d.incomplete,d.sparse],[1,1,1,1])
  assert.deepEqual([d.candidates,d.participating,d.eligible,d.used],[21,17,21,17])
  assert.equal(report.axes[3]!.left,1)
  assert.equal(report.sessions,5)
  assert.equal(report.sources.codex.withheld,1)
  assert.equal(d.response,1)
  assert.deepEqual(styleReport(files.reverse(),run),report)
})

test('large rows preserve complete validation and never skip an oversized rollback', t => {
  const padding = 'x'.repeat(5*1024**2)
  const row = {type:'event_msg',timestamp:at,ordinal:2,payload:{type:'thread_rolled_back',num_turns:1,padding}}
  const file = fixture(t,'legacy',lines([header('legacy'),legacy(marker),row]))
  const report = styleReport([file],run)
  assert.equal(report.diagnostics!.codex.large,1)
  assert.equal(report.sources.codex.uncertain,1)
  const capped = styleReport([file],{...run,limits:{lineBytes:4096}})
  assert.equal(capped.diagnostics!.codex.sizeLimit,1)
  assert.equal(capped.sources.codex.damaged,1)
  assert.equal(capped.sessions,0)
})

test('client metadata and turn aborts preserve verified inputs', t => {
  const cc = fixture(t,'claude-project',lines([project(1,marker),
    {type:'last-prompt',sessionId:thread,lastPrompt:marker},
    {type:'permission-mode',sessionId:thread,permissionMode:'default'}]))
  const cx = fixture(t,'legacy',lines([header('legacy'),legacy(marker),
    {type:'event_msg',timestamp:at,ordinal:2,payload:{type:'turn_aborted',reason:'interrupted'}}]))
  assert.deepEqual([cc,cx].map(f => styleReport([f],run).sessions),[1,1])
})

test('request copies, client settings and queue removals are detached and cannot supply evidence', t => {
  const rows = [
    {type:'api-request',params:{},requestDigest:marker,shapeHash:marker},
    {type:'api-request-blob',hash:marker,message:{role:'user',content:marker}},
    {type:'api-request-shape',shape:{},shapeHash:marker},
    ...[{type:'file-history-delta',messageId:id(1),backup:{}},{type:'mode',mode:'normal'},
      {type:'cost-state',totalCostUSD:1},{type:'atis-latch',atis:''},
      {type:'queue-operation',operation:'remove',reason:marker},
      {type:'queue-operation',operation:'popAll'},
      {type:'queue-operation',operation:'enqueue',content:[block(marker)]}]
      .map(row => ({...row,sessionId:thread}))
  ]
  const report = (extra:object[]) => styleReport([fixture(t,'claude-project',lines([...extra,project(1,marker)]))],run)
  const clean = report(rows)
  assert.equal(clean.sessions,1)
  assert.equal(clean.diagnostics!.claude.candidates,1)
  assert.ok(!JSON.stringify(clean).includes(marker))
  for (const change of [{uuid:id(1)},{sessionId:id(8)},{parentUuid:null},{forkedFrom:thread}])
    for (const row of rows) assert.equal(report([{...row,...change}]).sessions,0)
})

test('aborts break rollback proof and reject conflicting scope or a disguised rollback', t => {
  const event = (ordinal:number,type:string,extra:object) => ({type:'event_msg',timestamp:at,ordinal,payload:{type,...extra}})
  const report = (extra:object,rollback=false) => styleReport([fixture(t,'legacy',lines([header('legacy'),
    event(1,'turn_started',{turn_id:id(1)}),legacy(marker,2),
    event(3,'turn_aborted',{turn_id:id(1),reason:'interrupted',...extra}),
    ...(rollback ? [event(4,'thread_rolled_back',{num_turns:1})] : [])]))],run)
  assert.equal(report({duration_ms:10}).sessions,1)
  assert.equal(report({},true).sessions,0)
  for (const change of [{thread_id:id(9)},{turn_id:id(2)},{turn_id:1},{num_turns:1},{reason:marker}])
    assert.equal(report(change).sessions,0)
})

test('search and completion mirrors neither add pairs nor erase a proven tool minimum', t => {
  const report = (n:number,broken=false,scoped=true) => {
    const rows:unknown[] = [header('legacy'),...[1,2,3,4].map(i => legacy(marker,i))]
    const add = (type:string,payload:object) => rows.push({type,timestamp:at,ordinal:rows.length,payload})
    for (let i=0;i<n;i++) for (const type of ['function_call','function_call_output'])
      add('response_item',{type,call_id:id(i)})
    add('response_item',{type:'web_search_call'})
    add('event_msg',{type:'item_completed',...(scoped && {thread_id:thread,turn_id:id(1)}),item:{type:'CommandExecution',id:id(1)}})
    if (broken) add('response_item',{type:'function_call',call_id:id(10)})
    return styleReport([fixture(t,'legacy',lines(rows))],run)
  }
  const unscoped = report(4,false,false)
  assert.equal(unscoped.sessions,1)
  assert.equal(unscoped.diagnostics!.codex.unscopedItem,1)
  assert.equal(unscoped.axes[3]!.right,0)
  const confirmed = report(4)
  assert.equal(confirmed.axes[3]!.right,1)
  assert.equal(confirmed.diagnostics!.codex.pairs,4)
  assert.equal(confirmed.diagnostics!.codex.opaqueSearch,0)
  const partial = report(3).diagnostics!.codex
  assert.deepEqual([partial.opaque,partial.opaqueSearch,partial.opaqueCompletion,partial.pairs],[1,1,1,3])
  for (const r of [report(0),report(3),report(4,true)]) assert.equal(r.axes[3]!.pole,'?')
  assert.equal(report(3).axes[3]!.right,0)
  assert.equal(report(4,true).axes[3]!.right,0)
})

test('category impact counts distinct files and eligible inputs once per overlapping category', t => {
  const bad = {type:marker,message:{role:marker}}
  const files = [1,2].map(n => fixture(t,'claude-project',lines([
    project(1,marker),...(n===2 ? [project(2,marker)] : []),bad,bad,{type:'queue-operation',operation:marker,sessionId:thread}
  ]).replaceAll(thread,id(500+n)),id(500+n)+'.jsonl'))
  const report = styleReport([...files,files[0]!],run)
  assert.equal(report.sessions,0)
  assert.equal(report.diagnostics!.claude.withMessage,4)
  for (const key of ['unknownEvent','withMessage','queueAction'] as const)
    assert.deepEqual(report.impact!.claude[key],{files:2,inputs:3})
  assert.deepEqual(styleReport(files,{...run,from:'2026-02-01'}).impact!.claude.withMessage,{files:2,inputs:0})
  assert.equal(styleReport(files,{...run,limits:{readBytes:1}}).impact,undefined)
  assert.ok(!JSON.stringify(report).includes(marker))
})

test('six selection windows keep request copies out of counts and preserve nine inputs before an abort', t => {
  const cc = fixture(t,'claude-project',lines([project(1,marker),
    {type:'api-request-blob',hash:marker,message:{role:'user',content:marker}},
    {type:'permission-mode',sessionId:thread,permissionMode:null}]))
  const cx = fixture(t,'legacy',lines([header('legacy'),
    ...Array.from({length:9},(_,i)=>legacy(marker,i+1)),
    {type:'event_msg',timestamp:at,ordinal:10,payload:{type:'turn_aborted',turn_id:null,reason:'interrupted'}}]))
  for (const from of ['all','2025-12-01']) {
    const single = [cc,cx].map(file=>styleReport([file],{...run,from}))
    const mixed = styleReport([cc,cx],{...run,from})
    assert.equal(mixed.sessions,2)
    assert.deepEqual(mixed.diagnostics!.claude,single[0]!.diagnostics!.claude)
    assert.deepEqual(mixed.diagnostics!.codex,single[1]!.diagnostics!.codex)
    const {claude,codex} = mixed.diagnostics!
    assert.deepEqual([claude.used,claude.requestBlob,claude.isolated,codex.used,codex.aborted],[1,1,1,9,1])
    assert.ok(!JSON.stringify(mixed).includes(marker))
  }
})

test('Claude detached client envelopes coexist without creating or excluding inputs', t => {
  const rows = [
    {type:'api-request',sessionId:thread,version:1,echoWireToolInputs:true,account:marker,
      thread:{type:'main'},params:{},requestDigest:marker},
    {type:'api-request-shape',version:1,shapeHash:marker,shape:{}},
    {type:'file-history-delta',messageId:id(1),snapshotMessageId:id(2),backup:{},trackingPath:marker,timestamp:at},
    {type:'last-prompt',sessionId:thread,lastPrompt:null,leafUuid:id(1)},
    {type:'api-request-route',sessionId:thread,provider:marker,credential:marker},
    {type:'data-flow-records',sessionId:thread,v:1,records:[{message:marker}]},
    {type:'session-owner',sessionId:thread,accountUuid:id(2),organizationUuid:id(3)},
    {type:'tools-used',sessionId:thread,tools:[marker]}
  ]
  const report = (extra:object[]) => styleReport([fixture(t,'claude-project',lines([...extra,project(1,marker)]))],run)
  assert.deepEqual(rows.map(row => report([row]).sessions),rows.map(()=>1))
  const all = report(rows)
  assert.equal(all.sessions,1)
  assert.equal(all.diagnostics!.claude.used,1)
  assert.ok(!JSON.stringify(all).includes(marker))
  for (const row of rows) for (const extra of [{sessionId:id(7)},{uuid:id(9)},{parentUuid:null},{agentId:id(10)},
    {forkedFrom:thread},{message:{}},{[marker]:marker}]) assert.equal(report([{...row,...extra}]).sessions,0)
  for (const type of ['derived-from','history-suppression',marker])
    assert.equal(report([{type,sessionId:thread}]).sessions,0)
  assert.equal(report([{...rows[0],thread:{type:'main',sessionId:id(7)}}]).sessions,0)
})

test('Claude preview diagnostics separate missing scope, extra fields, content and history conflicts', t => {
  const preview = {type:'last-prompt',sessionId:thread,lastPrompt:marker}
  const cases = [
    [{sessionId:undefined},'promptMissing'], [{sessionId:null},'promptInvalid'],
    [{sessionId:id(3)},'promptConflict'], [{[marker]:true},'promptExtra'],
    [{parentUuid:null},'promptLinked'], [{lastPrompt:42},'promptContent']
  ] as const
  const report = (rows:object[]) => styleReport([fixture(t,'claude-project',lines(rows))],run)
  for (const [change,key] of cases) {
    const result = report([project(1,marker),{...preview,...change}])
    assert.equal(result.sessions,0)
    assert.equal(result.diagnostics!.claude[key],1)
    assert.deepEqual(result.impact!.claude[key],{files:1,inputs:1})
    assert.ok(!JSON.stringify(result).includes(marker))
  }
  const earlier = report([{...preview,sessionId:id(3)},project(1,marker)])
  assert.equal(earlier.sessions,0)
  assert.equal(earlier.diagnostics!.claude.promptConflict,1)
  const owner = {type:'session-owner',sessionId:thread,accountUuid:id(1)}
  const clash = report([owner,project(1,marker),{...owner,accountUuid:id(2)}])
  assert.equal(clash.sessions,0)
  assert.equal(clash.diagnostics!.claude.ownerConflict,1)
})

test('Claude category impact overlaps without duplicating dialogue or linking unscoped deltas', t => {
  const delta = {type:'file-history-delta',messageId:id(1),backup:{},trackingPath:marker}
  const files = [1,2,3,4,5].map(n => fixture(t,'claude-project',lines([
    {type:'api-request-shape',shapeHash:marker,version:1,shape:{}},
    {type:'api-request',version:1,params:{},shapeHash:marker},
    {type:'data-flow-records',sessionId:thread,v:1,records:[]},
    ...(n < 5 ? [delta,delta] : []),
    ...Array.from({length:n},(_,i)=>project(i+1,marker)),
    ...(n < 3 ? [{type:'last-prompt',sessionId:thread,lastPrompt:[block(marker)]}] : [])
  ]).replaceAll(thread,id(100+n)),id(100+n)+'.jsonl'))
  const result = styleReport(files,run)
  const d = result.diagnostics!.claude
  assert.deepEqual([result.sessions,d.requestVersion,d.deltaDetached,d.flowRecords,d.eligible,d.used],[5,10,8,5,15,15])
  assert.deepEqual(result.impact!.claude.deltaDetached,{files:4,inputs:10})
  assert.deepEqual(result.impact!.claude.promptContent,{files:2,inputs:3})
  assert.deepEqual(styleReport(files.reverse(),run),result)
  assert.equal(styleReport([fixture(t,'claude-project',lines([delta]))],run).sessions,0)
})

test('distribution abstentions partition only contributing histories and preserve exact ratio votes', t => {
  const files = [[1,2],[5000,2,2],[2,5000,2],[3,2,2],[4,2,2],[1,2,2]].map((sizes,n) =>
    fixture(t,'claude-project',lines(sizes.map((size,i)=>project(i+1,'x'.repeat(size))))
      .replaceAll(thread,id(100+n)),id(100+n)+'.jsonl'))
  const bad = fixture(t,'claude-project',lines([project(1,marker),{type:marker}]))
  const result = styleReport([...files,bad],run)
  const d = result.diagnostics!.claude
  assert.deepEqual([d.distributionShort,d.distributionLength,d.distributionRatio,d.distributionOther],[1,2,1,0])
  assert.deepEqual(result.impact!.claude.distributionLength,{files:2,inputs:6})
  const axis = result.axes[1]!
  assert.deepEqual([axis.left,axis.right,axis.pole,result.sessions],[1,1,'?',6])
})

test('detached Claude picker previews cannot inject dialogue, alter ancestry or hide scope conflicts', t => {
  const preview = {type:'last-prompt',sessionId:thread,leafUuid:id(1)}
  const report = (rows:object[]) => styleReport([fixture(t,'claude-project',lines([project(1,marker),...rows]))],run)
  const safe = [preview,{...preview,lastPrompt:null},{...preview,lastPrompt:[block(marker)]},
    {...preview,lastPrompt:{text:marker},version:1},{...preview,lastPromptHash:marker,truncated:true}]
  assert.deepEqual(safe.map(row=>report([row]).sessions),[1,1,1,1,1])
  const result = report(safe)
  assert.equal(result.diagnostics!.claude.used,1)
  assert.ok(!JSON.stringify(result).includes(marker))
  for (const change of [{sessionId:id(2)},{forkedFrom:thread},{isSidechain:false},{agentId:id(3)},
    {parentUuid:null},{message:{}},{[marker]:true},{version:{sessionId:id(2)}}])
    assert.equal(report([{...preview,...change}]).sessions,0)
})

test('preview and unknown state counters are finite and do not disclose keys or values', t => {
  const preview = {type:'last-prompt',sessionId:thread}
  const state = {type:marker,sessionId:thread}
  const rows = [project(1,marker),... [undefined,null,{},[],42].map(lastPrompt=>({...preview,lastPrompt})),
    {...preview,display:marker},{...preview,leafUuid:{}},state,...[[],{},marker].map(value=>({...state,[marker]:value}))]
  const report = styleReport([fixture(t,'claude-project',lines(rows))],run)
  assert.equal(report.sessions,0)
  const d = report.diagnostics!.claude
  assert.deepEqual([d.promptAbsent,d.promptNull,d.promptObject,d.promptArray,d.promptOther,d.promptSafe,d.promptLeaf],
    [3,1,1,1,1,1,1])
  assert.deepEqual([d.stateOnly,d.stateList,d.stateObject,d.stateScalar,d.withSession],[1,1,1,1,4])
  assert.ok(!JSON.stringify(report).includes(marker))
})

test('tool gap diagnostics distinguish missing mates and date boundaries without inventing pairs', t => {
  const call = project(5,[{type:'tool_use',id:id(20),name:marker}],'assistant')
  const result = project(6,[{type:'tool_result',tool_use_id:id(20)}])
  const outside = '2025-01-01T00:00:00Z'
  const report = (rows:object[]) => styleReport([fixture(t,'claude-project',lines([
    ...[1,2,3,4].map(n=>project(n,marker)),...rows
  ]))],run)
  for (const [rows,key] of [
    [[call],'missingResult'],[[{...result,parentUuid:id(4)}],'missingCall'],
    [[{...call,timestamp:outside},result],'windowPair'],[[call,{...result,timestamp:outside}],'windowPair']
  ] as const) {
    const d = report([...rows]).diagnostics!.claude
    assert.deepEqual([d.pairs,d.incomplete,d[key],d.windowPair+d.missingCall+d.missingResult+d.ambiguousPair],[0,1,1,1])
  }
  const paired = report([call,result]).diagnostics!.claude
  assert.deepEqual([paired.pairs,paired.incomplete,paired.sparse],[1,0,1])
})

test('only recognized detached state with consistent scope can coexist with Claude dialogue', t => {
  const records = [{type:'agent-setting',agentSetting:marker},{type:'ended-by-model',timestamp:at},
    {type:'frame-link',frameId:marker},{type:'memory-mode',memoryMode:marker},
    {type:'isolation-latch',isolation:true},{type:'denial-counts',counts:{}}]
  const report = (rows:object[]) => styleReport([fixture(t,'claude-project',lines([
    project(1,marker),...rows.map(row=>({sessionId:thread,...row}))
  ]))],run)
  const clean = report(records)
  assert.equal(clean.diagnostics!.claude.used,1)
  assert.equal(clean.diagnostics!.claude.unknownEvent,0)
  assert.ok(!JSON.stringify(clean).includes(marker))
  for (const row of records) for (const change of [{sessionId:id(9)},{agentId:id(1)},{parentUuid:null},{[marker]:true}])
    assert.equal(report([{...row,...change}]).sessions,0)
  const blocked = report(['relocated','fork-context-ref','observer-ref','dev-mods'].map(type=>({type})))
  assert.equal(blocked.sessions,0)
  assert.equal(blocked.diagnostics!.claude.unknownEvent,4)
})

test('an explicit empty preview can repeat a proven head but never select a different history', t => {
  const pointer = {type:'last-prompt',sessionId:thread,explicit:true,leafUuid:id(3)}
  const chain = [project(1,marker),project(2,marker,'assistant'),project(3,marker)]
  const report = (rows:object[]) => styleReport([fixture(t,'claude-project',lines(rows))],run)
  const safe = report([...chain,pointer,pointer,project(4,marker)])
  assert.equal(safe.sessions,1)
  assert.equal(safe.diagnostics!.claude.used,3)
  for (const change of [{leafUuid:id(1)},{leafUuid:id(6)},{leafUuid:null},{sessionId:id(5)},
    {explicit:1},{rewound:true},{rewound:marker},{[marker]:true},{agentId:id(3)}]) {
    const blocked = report([...chain,{...pointer,...change}])
    assert.equal(blocked.sessions,0)
    assert.ok(!JSON.stringify(blocked).includes(marker))
  }
  for (const rows of [[pointer,...chain],[chain[0]!,chain[2]!,pointer],
    [...chain,project(4,marker,'user',1),{...pointer,leafUuid:id(4)}]])
    assert.equal(report(rows).sessions,0)
})

test('absent preview extensions expose only fixed shapes, counts and risk flags', t => {
  const pointer = {type:'last-prompt',sessionId:thread,leafUuid:id(2)}
  const rows = [project(1,marker),project(2,marker),...[
    {explicit:true},{explicit:true,rewound:true,leafUuid:id(1)},
    {[marker]:null},{[marker]:[{role:marker}]},{[marker]:{parentUuid:marker}},
    {version:1,truncated:true,display:marker}
  ].map(extra=>({...pointer,...extra}))]
  const result = styleReport([fixture(t,'claude-project',lines(rows))],run)
  const d = result.diagnostics!.claude
  assert.equal(result.sessions,0)
  assert.deepEqual([d.promptOne,d.promptTwo,d.promptMany],[4,1,1])
  assert.deepEqual([d.promptHeadMatch,d.promptRewind,d.promptOldHead,d.promptHeadUnproven],[1,1,1,1])
  assert.deepEqual([d.promptEmpty,d.promptList,d.promptRecord,d.promptText,d.promptNumber,d.promptFlag],[1,1,1,1,1,3])
  assert.deepEqual([d.promptHistoryRisk,d.promptBodyRisk],[3,1])
  assert.ok(!JSON.stringify(result).includes(marker))
})

test('object diagnostics count rows once, preserve overlap, and never approve unknown events', t => {
  const state = {type:marker,sessionId:thread}
  const rows = [project(1,marker),...[{}, {mode:marker}, {usage:{durationMs:1}}, {items:[{content:marker},{role:marker}]}]
    .map(value=>({...state,[marker]:value})),{...state,a:{parentUuid:marker},b:{sessionId:marker}}]
  const file = fixture(t,'claude-project',lines(rows))
  const result = styleReport([file,file],run)
  const d = result.diagnostics!.claude
  assert.equal(result.sessions,0)
  assert.deepEqual([d.stateObject,d.objectSingle,d.objectMixed,d.objectFlat,d.objectEmpty,d.objectNested,d.objectList],
    [5,4,1,2,1,2,1])
  assert.deepEqual([d.objectHistory,d.objectBody,d.objectSettings,d.objectUsage,d.objectUnclassified],[1,1,1,1,1])
  assert.deepEqual(result.impact!.claude.objectUsage,{files:1,inputs:1})
  assert.equal(styleReport([file],{...run,limits:{readBytes:1}}).diagnostics,undefined)
  assert.ok(!JSON.stringify(result).includes(marker))
})

test('blank text cannot supply votes or turn short sessions into long ones', t => {
  for (const format of profiles) {
    const source = format === 'claude-project' ? 'claude' : 'codex'
    const analyze = (texts:string[]) => {
      const rows: unknown[] = texts.map((text,i) => source === 'claude' ? project(i+1,text) :
        format === 'legacy' ? legacy(text,i+1) : page([block(text)],i+1))
      if (source === 'codex') rows.unshift(header(format))
      return styleReport([201,202,203].map(n =>
        fixture(t,format,lines(rows).replaceAll(thread,id(n)),id(n)+'.jsonl')),run)
    }
    const blanks = ['', '   ', '\n\t', '\u3000']
    const empty = analyze([...blanks,...blanks])
    assert.equal(empty.code,'????',format)
    assert.equal(empty.sessions,0)
    assert.equal(empty.sources[source].empty,3)
    const mixed = analyze([...blanks,'abcd','x','x','x'])
    assert.equal(mixed.code,'SFED')
    const d = mixed.diagnostics![source]
    assert.deepEqual([d.candidates,d.eligible,d.used],[24,12,12])
    const long = analyze(['x'.repeat(4097),'x','x','x'])
    assert.equal(long.code,'S?ED')
    assert.equal(long.diagnostics![source].used,12)
  }
})

test('all two-client vote splits through ten sessions respect coverage, agreement and client veto', () => {
  const groups = (source:string) => {
    const cases = []
    for (let n=0; n<=10; n++) for (let a=0; a<=n; a++) for (let b=0; b<=n-a; b++) {
      const votes = Array.from({length:n},(_,i) => ({source,code:i<a ? 'SFED' : i<a+b ? 'LBVT' : '????'}))
      cases.push({votes,n,a,b})
    }
    return cases
  }
  const codex = groups('codex')
  for (const x of groups('claude')) for (const y of codex) {
    const total = x.n+y.n
    if (total > 10) continue
    const a = x.a+y.a, b = x.b+y.b, clear = a+b
    const conflict = (x.a-x.b)*(y.a-y.b) < 0
    const open = conflict || clear < 3 || clear*2 < total || Math.max(a,b) < 2*Math.min(a,b)
    const result = aggregateStyle([...x.votes,...y.votes])
    assert.equal(result.code,open ? '????' : a>b ? 'SFED' : 'LBVT')
    assert.ok(result.axes.every(axis => axis.conflict === conflict && axis.left === a && axis.right === b))
  }
})

test('length ratios use the median, exclude the opening from rhythm and require a strict majority', () => {
  assert.equal(sessionStyle([9,2,8],0),'S???')
  assert.equal(sessionStyle([10,2,8],0),'SF??')
  assert.equal(sessionStyle([2,1,7],0),'SB??')
  assert.equal(sessionStyle([1,4,6,18],4),'SB?T')
  assert.equal(sessionStyle([100,4,6,4],3),'SFE?')
  assert.equal(sessionStyle([1,3,9,3],0),'SBVD')
  assert.equal(sessionStyle([10,5,5,5,5,5,5],7),'?FET')
})
