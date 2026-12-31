import assert from 'node:assert/strict'
import { PassThrough } from 'node:stream'
import test from 'node:test'
import { terminalPaths } from '../../src/local/picker.js'

test('terminal EOF, cancellation and retry settle without retaining input listeners', { timeout: 2000 }, async () => {
  const input = new PassThrough()
  const prompt = new PassThrough()
  const controller = new AbortController()
  const pending = terminalPaths(input, prompt, controller.signal)
  controller.abort()
  assert.deepEqual(await pending, [])
  const path = 'C:\\示例 文件\\demo.jsonl'
  for (const line of ['', path, '"'+path+'"', "'"+path+"'"]) {
    const retry = terminalPaths(input, prompt, new AbortController().signal)
    input.write(line + '\r\n')
    assert.deepEqual(await retry, line ? [path] : [])
  }
  const last = terminalPaths(input, prompt, new AbortController().signal)
  input.end()
  assert.deepEqual(await last, [])
  assert.equal(input.listenerCount('data'), 0)
})
