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

test('Claude text beside a single call contributes only to interval totals', t => {
  function cards(extra: object[] = [], mixedResult = false, counts = [0,5,0]) {
    const data = beats(counts)
    for (const { message } of data) {
      if (!Array.isArray(message.content)) continue
      if (message.role === 'assistant') message.content.unshift({type:'text',text:marker},...extra)
      else if (mixedResult) message.content.push({type:'text',text:marker})
    }
    return highlights([fixture(t,'claude-project',lines(data))],run).cards
  }
  assert.deepEqual(cards(),[{ kind:'peak', counts:[0,5,0] }])
  assert.deepEqual(cards([],false,[5]),[])
  assert.deepEqual(cards([],true),[])
  assert.deepEqual(cards([{type:'image'}]),[])
  assert.deepEqual(cards([{type:'tool_use',id:'second',name:'Read',input:{}}]),[])
})

test('Codex tool totals count input intervals independent of trailing assistant views', t => {
  for (const format of ['legacy','paginated'] as const) {
    const cards = (mode: 'same' | 'different' | 'otherTurn' | 'unlinked' | 'duplicateResult') => {
      const data: unknown[] = [header(format)]
      for (const n of [0,5,0,-1]) {
        const turn = data.length
        data.push(format === 'legacy' ? legacy(marker,turn) : page([block(marker)],turn))
        if (n < 0) break
        if (mode === 'unlinked') data.push(view(marker,data.length))
        for (let i = 0; i < n; i++) {
          const call_id = id(100+i)
          const add = (type: string) => data.push({ type:'response_item', timestamp:at,
            ordinal:data.length, payload:{type,call_id} })
          add('function_call')
          add('function_call_output')
          if (mode === 'duplicateResult') add('function_call_output')
        }
        data.push(view(marker,data.length,'assistant'))
        data.push(event({type:'agent_message',message:mode === 'different' ? 'other' : marker,
          turn_id:mode === 'otherTurn' ? id(900) : undefined},data.length))
      }
      return highlights([fixture(t,format,lines(data))],run).cards
    }
    for (const mode of ['same','different'] as const)
      assert.deepEqual(cards(mode),[{ kind:'peak', counts:[0,5,0] }])
    for (const mode of ['otherTurn','unlinked','duplicateResult'] as const)
      assert.ok(!cards(mode).some(c => 'counts' in c))
  }
})

test('exact change requires unequal inputs and an exact trimmed code point sum', t => {
  for (const format of ['claude-project','legacy','paginated'] as const) {
    const cards = (a: string, b: string, c: string) => {
      const user = (n: number, s: string) => format === 'legacy' ? legacy(s,n) : page([block(s)],n)
      const data = format === 'claude-project'
        ? [project(1,a),project(2,b,'assistant'),project(3,c)]
        : [header(format),user(1,a),view(b,2,'assistant'),user(3,c)]
      return highlights([fixture(t,format,lines(data))],run).cards
    }
    assert.deepEqual(cards(' 😀甲 ',' 12345678 ','abcdef'),[{kind:'balance'}])
    assert.deepEqual(cards('😀甲','123456789','abcdef'),[])
    assert.deepEqual(cards('abc','1234567','defg'),[])
    assert.deepEqual(cards('abcd','12345678','efgh'),[])
  }
})

test('reverse order needs every unique return in reverse before an adjacent reply', t => {
  const cards = (n: number, returns: number[], end = true) => {
    const data = [input(1)]
    for (let i = 1; i <= n; i++)
      data.push(project(data.length+1,[{ type:'tool_use', name:'Read', id:id(i), input:{} }],'assistant'))
    for (const i of returns)
      data.push(project(data.length+1,[{ type:'tool_result', tool_use_id:id(i), content:marker }]))
    if (end) data.push(reply(data.length+1))
    return highlights([fixture(t,'claude-project',lines(data))],run).cards
  }
  for (const n of [2,3,8,9]) {
    const order = Array.from({length:n},(_,i) => n-i)
    assert.deepEqual(cards(n,order),n > 8 ? [] : [{kind:'reverse',count:n}])
    assert.deepEqual(cards(n,order,false),[])
    assert.deepEqual(cards(n,order.slice(0,-1)),[])
    assert.deepEqual(cards(n,order.toReversed()),[])
  }
  for (const order of [[3,2,2],[3,2,1,1],[3,1,2],[4,2,1]])
    assert.deepEqual(cards(3,order),[])
})

test('three consecutive recorded dates can fill a quiet reel, never replace a single-history scene', t => {
  let key = 500
  const day = (n: number, rows = [input(1),reply(2)]) => fixture(t,'claude-project',
    lines(rows).replaceAll(thread,id(key++)).replaceAll('2026-01-10','2026-01-'+n))
  const first = day(10), second = day(11), third = day(12)
  const trio = [first,second,third]
  const expected = {status:'highlights',state:'complete',cards:[{kind:'solo'}],more:[]}
  assert.deepEqual(highlights([...trio,first],run),expected)
  assert.deepEqual(highlights(trio.toReversed(),run),expected)
  assert.deepEqual(highlights([...trio,day(11),day(11)],run).cards,[{kind:'extra',outer:1,middle:3}])
  assert.deepEqual(highlights([...trio,day(10),day(10),day(12),day(12)],run).cards,[{kind:'interlude',outer:3,middle:1}])
  const later = [...trio,day(13),day(13),day(14),day(14),day(14)]
  for (const files of [later,later.toReversed()]) assert.deepEqual(highlights(files,run).cards,[{kind:'stairs'}])
  const normal = day(13,streak)
  assert.deepEqual(highlights([...trio,normal],run),highlights([normal],run))
  assert.deepEqual(highlights(trio,{...run,from:'2026-01-11'}).cards,[])
  assert.deepEqual(highlights(trio,{...run,through:'2026-01-11'}).cards,[])
  assert.deepEqual(highlights([first,second,day(13)],run).cards,[])
  const damaged = fixture(t,'claude-project',lines([input(1),'{']).replaceAll(thread,id(999)))
  const partial = highlights([...trio,damaged],run)
  assert.equal(partial.state,'partial')
  assert.deepEqual(partial.cards,[])
  const copy = fixture(t,'claude-project',lines([input(1),reply(2)]).replaceAll(thread,id(500)))
  assert.deepEqual(highlights([...trio,copy],run).cards,[])
})

test('daily pairs require same-file physical adjacency and one local date in both Codex formats', t => {
  for (const f of ['legacy','paginated'] as const) {
    let key = 600
    const session = (n: number, mode = '') => {
      const date = '2026-01-'+n
      const u = f === 'legacy' ? legacy(marker) : page([block(marker)],1)
      const ms = Date.parse(date+'T11:00Z')
      if (f === 'paginated') Object.assign(u.payload,{completed_at_ms:ms,started_at_ms:ms-500})
      const a = view(marker,mode === 'gap' ? 3 : 2,'assistant')
      if (mode === 'night') a.timestamp = date+'T18:00:00Z'
      if (mode === 'missing') a.timestamp = ''
      const rows = [header(f),...mode==='reply'?[]:[u],...mode==='input'?[]:[a]]
      const tid = id(key++)
      return fixture(t,f,lines(rows).replaceAll(thread,tid).replaceAll('2026-01-10',date),
        'rollout-'+date+'T11-00-00-'+tid+'.jsonl')
    }
    const pair = [session(10),session(11)]
    const files = [...pair,session(12,'night')]
    assert.deepEqual(highlights(files,run).cards,[{kind:'solo'}])
    assert.deepEqual(highlights(files,{...run,zone:'Asia/Shanghai'}).cards,[])
    for (const mode of ['gap','missing']) assert.deepEqual(highlights([...pair,session(12,mode)],run).cards,[])
    assert.deepEqual(highlights([...pair,session(12,'input'),session(12,'reply')],run).cards,[])
  }
})

test('excluded Claude metadata alone cannot suppress independent highlights', t => {
  const make = (rows: unknown[]) => fixture(t,'claude-project',lines(rows,true))
  const a = make(streak)
  const tags = [{type:'custom-title'}, {type:'tag'}, {type:'agent_metadata'}]
  const metadata = make(tags)
  const expected = highlights([a],run)
  assert.equal(expected.cards.length,1)
  for (const files of [[a,metadata],[metadata,a]]) assert.deepEqual(highlights(files,run),expected)
  for (const tail of ['{',{type:'unknown'}]) {
    const unrelated = fixture(t,'claude-project',lines([...tags,tail]),id(901)+'.jsonl')
    assert.deepEqual(highlights([unrelated,a],run).cards,expected.cards)
    const broken = make([...tags,tail])
    const result = highlights([a,broken],run)
    assert.equal(result.state,'partial')
    assert.deepEqual(result.cards,[])
    assert.equal(result.quietReason,'withheld')
    const single = fixture(t,'legacy',lines([header('legacy'),legacy(marker)]))
    assert.equal(highlights([a,broken,single],run).quietReason,'noMatch')
    assert.equal(highlights([single,broken,a],{...run,from:'2026-02-01'}).quietReason,'noInputs')
  }
})

test('known Codex tools preserve independent scenes without joining across a search', t => {
  const response = (ordinal: number, payload: object) => ({type:'response_item',timestamp:at,ordinal,payload})
  const rows = [header('legacy'),legacy('a'),
    response(2,{type:'custom_tool_call',call_id:'c',name:'demo',input:marker}),
    response(3,{type:'custom_tool_call_output',call_id:'c',output:marker}),
    legacy('b',4),view(marker,5,'assistant'),legacy('c',6)]
  const damaged = fixture(t,'claude-project',lines([input(1),'{']))
  const single = fixture(t,'legacy',lines(rows))
  assert.deepEqual(highlights([single,damaged],run).cards,[{kind:'middle'}])
  const split = fixture(t,'legacy',lines([...rows.slice(0,-1),
    response(6,{type:'web_search_call',status:'completed'}),legacy('c',7)]))
  assert.deepEqual(highlights([split],run),{status:'highlights',state:'complete',cards:[],more:[]})
})

test('Codex auxiliary records preserve independent scenes but never join their sides', t => {
  const base = [header('paginated'), page([block('a')]), view(marker,2,'assistant'), page([block('b')],3)]
  const scoped = { thread_id: thread, turn_id: id(1) }
  const extra = [
    { type:'world_state', payload:{ full:true, state:{} } },
    { type:'response_item', payload:{ type:'additional_tools', id:id(2), tools:[] } },
    event({ type:'thread_settings_applied', thread_id:thread, thread_settings:{} }),
    event({ type:'raw_response_completed', response_id:id(3) }),
    ...['Extension','ImageView','McpToolCall','ContextCompaction'].map(type =>
      event({ type:'item_completed', ...scoped, item:{ type, id:id(4) } }))
  ]
  const check = (rows: object[]) => highlights([fixture(t,'paginated',lines(rows))],run)
  const append = (rows: object[]) => check([...base,...rows.map((r,i)=>({...r,timestamp:at,ordinal:i+4}))])
  assert.deepEqual(append(extra).cards,[{kind:'middle'}])
  for (const payload of [{type:'raw_response_completed'}, { type:'thread_settings_applied',thread_id:id(2),thread_settings:{} },
    { type:'item_completed',...scoped,item:{type:'Future',id:id(4)} }]) {
    assert.equal(append([event(payload)]).state,'partial')
  }
  assert.equal(append([{type:'world_state',payload:{full:true}}]).state,'partial')
  assert.equal(check([...base.slice(0,2),{...extra[0],timestamp:at,ordinal:2},view(marker,3,'assistant'),page([block('b')],4)]).cards.length,0)
})

test('catch practice counts distinct turns with physically adjacent matched pairs in one history', t => {
  function match(turns: number[], mismatch = false, gap = false) {
    const rows = turns.flatMap((turn,i) => {
      const n = i*(gap ? 5 : 4)+1
      return [event({ type:'token_count' },n),page([block(marker)],n+1,turn),
        event({ type:'item_completed', thread_id:thread, turn_id:id(mismatch ? turn+20 : turn),
          item:{ type:'AgentMessage', id:id(n+2), content:[block(marker)] } },gap ? n+3 : n+2),
        event({ type:'token_count' },gap ? n+4 : n+3)]
    })
    return highlights([fixture(t,'paginated',lines([header('paginated'),...rows]))],run)
  }
  assert.deepEqual(match([1,2,3,4,4]).cards,[{kind:'catch',count:4}])
  assert.deepEqual(match([1,2,3,3]).cards,[])
  assert.deepEqual(match([1,2,3,4],true).cards,[])
  assert.deepEqual(match([1,2,3,4],false,true).cards,[])
})
