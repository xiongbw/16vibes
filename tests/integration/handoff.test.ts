import { restoreSelection, type Draft } from '../../src/web/reload.js'
import test from 'node:test'
import assert from 'node:assert/strict'

test('reload handoff is entry-specific, single-use and expires even with delayed timers', async t => {
  t.mock.timers.enable({ apis: ['Date','setTimeout'], now: 1000 })
  const worker = new EventTarget()
  Reflect.set(globalThis, 'self', worker)
  t.after(() => { Reflect.deleteProperty(globalThis, 'self') })
  await import('../../src/web/handoff.js')
  function send(entry: string, key?: string, interrupt = false) {
    const replies: unknown[] = []
    const port = {
      postMessage: (value: unknown) => replies.push(value),
      onmessage: (_event: unknown) => {}
    }
    worker.dispatchEvent(Object.assign(new Event('connect'), { ports: [port] }))
    port.onmessage({ data: { entry, key, preferences: { language: 'en' } } })
    if (replies[0] && !interrupt) port.onmessage({ data: { entry, received: true } })
    return replies
  }
  const key = 'a'.repeat(64)
  const expected = [{ key, preferences: { language: 'en' } }]
  assert.deepEqual(send('one', key), [])
  assert.deepEqual(send('two'), [''])
  // The first replacement document disappears before its message arrives.
  assert.deepEqual(send('one', undefined, true), expected)
  assert.deepEqual(send('one'), expected)
  assert.deepEqual(send('one'), [''])
  send('one', key)
  t.mock.timers.setTime(9000)
  assert.deepEqual(send('one'), [''])
  send('one', key)
  t.mock.timers.tick(8000)
  assert.deepEqual(send('one'), [''])
})

test('an empty selection and an incomplete custom date survive a reload without authorization', () => {
  const draft: Draft = {
    mode: 'style', sources: [], checks: [],
    dates: { period:'custom', zone:'UTC', from:'2026-02-18', through:'' }
  }
  const result = restoreSelection({ files:[], grant:'unused' }, draft)
  assert.deepEqual(result, { mode:'style', dates:draft.dates, files:[] })
})

test('reload applies unsubmitted checks by ID without reselecting changed files', () => {
  const draft: Draft = {
    mode:'style', sources:['codex'], checks:[['a',false],['b',true],['c',true]],
    dates:{ period:'all', zone:'UTC', from:'', through:'' }
  }
  const file = { source:'codex' as const, name:'example.jsonl', bytes:1, standard:true, checked:true }
  const files = [{ ...file, id:'c', stale:true as const }, { ...file, id:'a' }, { ...file, id:'d', checked:false }]
  const restored = restoreSelection({ files },draft)
  assert.deepEqual(restored.files?.map(f=>[f.id,f.checked]),[['c',false],['a',false],['d',false]])
  assert.equal(files[1]!.checked,true)
})
