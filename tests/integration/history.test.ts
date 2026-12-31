import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import type { Observation } from '../../src/contracts/index.js'
import { scan } from '../../src/reader/index.js'
import { Token } from '../../src/reader/json.js'
import { at, block, event, fixture, header, id, legacy, lines, marker, page, project, run, thread, view,
  type Format } from '../fixtures/sessions.js'

function inspect(t: TestContext, format: Format, rows: unknown[]) {
  const observations: Observation[] = []
  const texts: string[] = []
  const batch = scan([fixture(t, format, lines(rows))], run, {
    observation: o => observations.push(o),
    text: (_, __, s) => texts.push(s)
  })
  assert.equal(batch.status, 'complete')
  assert.equal(batch.files[0]?.status, 'verified')
  assert.equal(observations.length, rows.length)
  assert.ok(!JSON.stringify([batch, observations]).includes(marker))
  return { texts, observations, reasons: batch.coverage.reasons }
}

const start = (n: number, turn = 1) => event({ type: 'task_started', turn_id: id(turn) }, n)
const end = (n: number, turn = 1) => event({ type: 'task_complete', turn_id: id(turn) }, n)
const undo = (n: number, count = 1) => event({ type: 'thread_rolled_back', num_turns: count }, n)
const context = (turn: number) => ({ ...event({ turn_id: id(turn) }, 3), type: 'turn_context' })
const pag = header('paginated')
const a = page([block(marker)], 2, 1)
const b = page([block('second')], 5, 1)

test('one complete turn can include a matching context and multiple inputs', t => {
  const rows = [pag, start(1), a, context(1), { ...b, ordinal: 4 }, end(5), undo(6)]
  for (const data of [rows, rows.map(r => ({ ...r, ordinal: undefined }))]) {
    const result = inspect(t, 'paginated', data)
    assert.deepEqual(result.texts, [])
    assert.equal(result.reasons.withdrawn, 5)
    assert.equal(result.reasons.ambiguous_history, undefined)
  }
})

test('a repeated start under the same turn ID cannot prove a second user turn', t => {
  const result = inspect(t, 'paginated', [pag, start(1), a, end(3), start(4), b, end(6), undo(7)])
  assert.deepEqual(result.texts, [])
  assert.ok(result.reasons.ambiguous_history)
  assert.equal(result.reasons.withdrawn, undefined)
  const valid = inspect(t, 'paginated', [pag, start(1), a, end(3), start(4, 2),
    page([block('second')], 5, 2), end(6, 2), undo(7, 2)])
  assert.equal(valid.reasons.withdrawn, 6)
})

test('rollback requires ordinal continuity inside and after the turn', t => {
  for (const [input, finish, roll] of [[2,3,7], [2,6,7], [5,6,7], [undefined,3,4]] as const) {
    const rows = [header('legacy'), start(1), { ...legacy(marker), ordinal: input },
      end(finish), undo(roll), legacy('new', roll + 1)]
    const result = inspect(t, 'legacy', rows)
    assert.deepEqual(result.texts, ['new'])
    assert.equal(result.reasons.withdrawn, undefined)
    assert.ok(result.reasons.ambiguous_history)
  }
})

test('a different explicit turn context breaks the chain', t => {
  for (const metadata of [undefined, { harness_authored_configuration: true }]) {
    const result = inspect(t, 'paginated', [pag, start(1), a, { ...context(99), metadata }, end(4), undo(5)])
    assert.equal(result.reasons.withdrawn, undefined)
    assert.ok(result.reasons.ambiguous_history)
    assert.deepEqual(result.texts, [])
  }
})

test('preserve assistant context shared by two competing continuations', t => {
  const result = inspect(t, 'claude-project', [project(1, 'base'), project(2, 'common', 'assistant'),
    project(3, 'reply A'), project(4, 'reply B', 'user', 2)])
  assert.deepEqual(result.texts, ['base', 'common'])
  assert.equal(result.reasons.ambiguous_history, 2)
})

test('withhold assistant paths unique to competing continuations in either row order', t => {
  const prefix = [project(1, 'base'), project(2, 'common', 'assistant')]
  const branches = [project(3, marker, 'assistant'), project(4, marker, 'assistant'), project(5, 'reply A'),
    project(6, marker, 'assistant', 2), project(7, 'reply B')]
  for (const suffix of [branches, branches.toReversed()]) {
    const result = inspect(t, 'claude-project', [...prefix, ...suffix])
    assert.deepEqual(result.texts, ['base', 'common'])
    assert.equal(result.reasons.ambiguous_history, 5)
  }
})

const assistant = (owner: string | undefined) => event({ type: 'item_completed', thread_id: owner,
  turn_id: id(1), item: { type: 'AgentMessage', id: id(2), content: [block('reply')] } })

test('matching assistant context survives and a foreign user cannot poison its local counterpart', t => {
  const other = { ...a, payload: { ...a.payload, thread_id: id(99) }, ordinal: 3 }
  const result = inspect(t, 'paginated', [pag, assistant(thread), a, other])
  assert.deepEqual(result.texts, ['reply', marker])
  assert.equal(result.reasons.invalid_shape, 1)
  assert.equal(result.reasons.identity_conflict, undefined)
})

test('reject foreign and unscoped completed assistant messages before projecting text', t => {
  for (const owner of [id(99), undefined]) {
    const result = inspect(t, 'paginated', [pag, assistant(owner), a])
    assert.deepEqual(result.texts, [marker])
    assert.equal(result.reasons.invalid_shape, 1)
    assert.deepEqual(result.observations[1]?.fragments, [])
  }
})

test('explicit foreign thread IDs cannot supply legacy context or roll back the local thread', t => {
  const foreign = (row: { payload: object }) => ({ ...row, payload: { ...row.payload, thread_id: id(99) } })
  const result = inspect(t, 'legacy', [header('legacy'), start(1), legacy('local', 2), end(3),
    foreign(undo(4)), foreign(event({ type: 'agent_message', message: marker }, 5)),
    foreign(view(marker, 6, 'assistant')), view('context', 7, 'assistant')])
  assert.deepEqual(result.texts, ['local', 'context'])
  assert.equal(result.reasons.invalid_shape, 3)
  assert.equal(result.reasons.withdrawn, undefined)
})

for (const flag of ['inherited_user_message', 'harness_authored_configuration', 'compaction_output']) {
  test('reconcile same-key input before filtering ' + flag, t => {
    for (const text of ['different', marker]) {
      const other = { ...page([block(text)], 2, 1), metadata: { [flag]: true } }
      for (const [first, second] of [[a, other], [other, a]] as const) {
        const result = inspect(t, 'paginated', [pag, first, { ...second, ordinal: 3 }])
        assert.deepEqual(result.texts, [])
        assert.equal(result.reasons.identity_conflict, 2)
        assert.equal(result.reasons[flag === 'inherited_user_message' ? 'inherited' : 'generated'], 1)
        for (const o of result.observations.slice(1)) {
          assert.ok(o.links.some(l => l.kind === 'duplicate' && l.state === 'conflicting'))
        }
      }
    }
  })
}

test('identical item bytes across a fork cutoff cannot erase an origin conflict', t => {
  const h = { ...pag, payload: { ...pag.payload, forked_from_id: id(10), forked_from_ordinal_exclusive: 3 } }
  const result = inspect(t, 'paginated', [h, a, { ...a, ordinal: 3 }])
  assert.equal(result.reasons.identity_conflict, 2)
  assert.deepEqual(result.texts, [])
})

test('disputed, foreign and withdrawn message bodies stay undecoded', t => {
  const decode = Token.prototype.decode
  const decoded: string[] = []
  t.mock.method(Token.prototype, 'decode', function(this: Token, bytes: Buffer) {
    const value = decode.call(this, bytes)
    if (value === marker || value === 'reply') decoded.push(value)
    return value
  })
  inspect(t, 'paginated', [pag, start(1), a, end(3), start(4), b, end(6), undo(7)])
  inspect(t, 'paginated', [pag, start(1), a, end(3), undo(4)])
  inspect(t, 'claude-project', [project(1, 'base'), project(2, marker, 'assistant'), project(3, marker),
    project(4, marker, 'assistant', 1), project(5, marker)])
  inspect(t, 'paginated', [pag, assistant(id(99))])
  inspect(t, 'paginated', [pag, a, { ...a, ordinal: 3, metadata: { inherited_user_message: true } }])
  assert.deepEqual(decoded, [])
})

test('Codex custom tools link only within their family and never expose bodies', t => {
  for (const format of ['legacy','paginated'] as const) {
    const response = (ordinal: number, type: string, extra = {}) => ({
      type:'response_item', timestamp:at, ordinal, payload:{ type, call_id:'same', ...extra }
    })
    const call = response(1,'custom_tool_call',{name:marker,input:marker})
    const { observations, texts } = inspect(t,format,[header(format),call,
      response(2,'function_call'),response(3,'custom_tool_call_output',{output:[{type:'input_text',text:marker}]}),
      response(4,'function_call_output'),response(5,'web_search_call',{action:{type:'search',query:marker}}),
      response(6,'custom_tool_call_output',{output:42}),response(7,'custom_tool_call'),
      response(8,'web_search_call',{action:42}),response(9,'unknown_call')])
    assert.deepEqual(texts,[])
    assert.equal(observations[3]?.links[0]?.target?.row,2)
    assert.equal(observations[4]?.links[0]?.target?.row,3)
    assert.equal(observations[5]?.fragments[0]?.kind,'boundary')
    assert.deepEqual(observations.slice(6).map(o => o.disposition),['invalid','invalid','invalid','unsupported'])
  }
})
