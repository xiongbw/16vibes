import test from 'node:test'
import assert from 'node:assert/strict'

test('reload handoff is entry-specific, single-use and expires even with delayed timers', async t => {
  t.mock.timers.enable({ apis: ['Date','setTimeout'], now: 1000 })
  const worker = new EventTarget()
  Reflect.set(globalThis, 'self', worker)
  t.after(() => { Reflect.deleteProperty(globalThis, 'self') })
  await import('../../src/web/handoff.js')
  function send(entry: string, key?: string, interrupt = false) {
    const replies: string[] = []
    const port = {
      postMessage: (value: string) => replies.push(value),
      onmessage: (_event: unknown) => {}
    }
    worker.dispatchEvent(Object.assign(new Event('connect'), { ports: [port] }))
    port.onmessage({ data: { entry, key } })
    if (replies[0] && !interrupt) port.onmessage({ data: { entry, received: true } })
    return replies
  }
  const key = 'a'.repeat(64)
  assert.deepEqual(send('one', key), [])
  assert.deepEqual(send('two'), [''])
  // The first replacement document disappears before its message arrives.
  assert.deepEqual(send('one', undefined, true), [key])
  assert.deepEqual(send('one'), [key])
  assert.deepEqual(send('one'), [''])
  send('one', key)
  t.mock.timers.setTime(9000)
  assert.deepEqual(send('one'), [''])
  send('one', key)
  t.mock.timers.tick(8000)
  assert.deepEqual(send('one'), [''])
})
