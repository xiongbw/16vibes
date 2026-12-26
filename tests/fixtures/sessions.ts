import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { TestContext } from 'node:test'
import type { Selection } from '../../src/contracts/index.js'

export const profiles = ['claude-project', 'legacy', 'paginated'] as const
export type Format = typeof profiles[number]
export const at = '2026-01-10T11:00:00.000Z'
export const thread = '00000000-0000-4000-8000-000000000001'
export const marker = 'SYNTHETIC_PRIVATE_MARKER'
export const run = { asOf: Date.parse('2026-02-28T12:00Z'), zone: 'UTC' }
export const block = (text: string) => ({ type: 'text', text, text_elements: [] })
export const id = (n: number) => '00000000-0000-4000-8001-' + String(n).padStart(12, '0')

export function project(n: number, content: unknown, role = 'user', parent = n - 1) {
  return {
    type: role, sessionId: thread, uuid: id(n), parentUuid: parent ? id(parent) : null,
    timestamp: at, cwd: '/synthetic', version: '2.1.358', isSidechain: false,
    message: { role, content }
  }
}

export function header(mode: string) {
  return { timestamp: at, type: 'session_meta', ordinal: 0, payload: {
    session_id: thread, id: thread, source: 'cli', history_mode: mode,
    timestamp: at, cli_version: '0.180.0', originator: 'codex_cli_rs', cwd: '/synthetic'
  } }
}
export function event(payload: object, ordinal = 1) {
  return { type: 'event_msg', timestamp: at, payload, ordinal }
}
export function legacy(message: string, ordinal = 1) {
  return event({ type: 'user_message', message, local_images: [], text_elements: [] }, ordinal)
}
export function page(content: unknown[], n = 1, turn = n) {
  return event({ type: 'item_completed', thread_id: thread, turn_id: id(turn),
    item: { type: 'UserMessage', id: id(n), content },
    started_at_ms: Date.parse(at) - 500, completed_at_ms: Date.parse(at) }, n)
}
export function view(text: string, n = 2, role = 'user') {
  return { timestamp: at, type: 'response_item', ordinal: n, payload: {
    type: 'message', role, content: [{ type: role === 'user' ? 'input_text' : 'output_text', text }]
  } }
}

export function ordinary(format: Format) {
  const prompt = '先比较布局。' + marker
  if (format === 'claude-project') return [
    project(1, prompt),
    project(2, [{ type: 'text', text: 'Here are the layouts.' },
      { type: 'tool_use', name: 'Read', id: 'read1', input: { file_path: '/synthetic' } }], 'assistant'),
    project(3, [{ type: 'tool_result', tool_use_id: 'read1', content: marker }]),
    project(4, '采用第一版。')
  ]
  const input = (n: number) => format === 'legacy' ? legacy(prompt, n) : page([block(prompt)], n)
  return [header(format), input(1), view(prompt), input(3)]
}

export function lines(rows: unknown[], end = false) {
  return rows.map(row => typeof row === 'string' ? row : JSON.stringify(row)).join('\n') + (end ? '\n' : '')
}
export function fixture(t: TestContext, format: Format, data: string | Buffer, name?: string): Selection {
  const dir = mkdtempSync(join(tmpdir(), 'vibes-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const claude = format === 'claude-project'
  const path = join(dir, name ?? (claude ? thread : 'rollout-2026-01-10T11-00-00-' + thread) + '.jsonl')
  writeFileSync(path, data, { mode: 0o600 })
  return { path, source: claude ? 'claude' : 'codex' }
}

// Four independent goals per format. A missing original leaves a model view
// in Codex and generated context in the Claude fixture.
export function pairedSession(format: Format, goal: number, mirror: boolean, loss: string) {
  const date = goal < 2 ? at : '2026-01-11T11:00:00Z'
  const name = ['reader','planner','calendar','catalog'][goal]
  const opening = mirror ? 'Try a prototype first for the ' + name + '.'
    : 'Compare layouts first for the ' + name + '. Support offline reading and landscape columns.'
  const work = mirror ? 'Here is the prototype.' : 'Here is the layout comparison.'
  const question = loss === 'options' ? work : work + ' SQLite and JSON both work. Which one?'
  const answer = mirror ? 'I choose SQLite. Show me everything together.'
    : 'You choose storage. Show me each stage.'
  const session = id(goal + 100)
  if (format === 'claude-project') {
    return [{ ...project(1, opening), isMeta: loss === 'opening' }, project(2, question, 'assistant'),
      { ...project(3, answer), isMeta: loss === 'answer' }].map(r => ({ ...r, sessionId: session, timestamp: date }))
  }
  const h = header(format)
  const user = (body: string, n: number) => {
    if (format === 'legacy') return legacy(body, n)
    const r = page([block(body)], n)
    return { ...r, payload: { ...r.payload, thread_id: session,
      started_at_ms: Date.parse(date), completed_at_ms: Date.parse(date) } }
  }
  return [{ ...h, payload: { ...h.payload, id: session, session_id: session } },
    loss === 'opening' ? view(opening,1) : user(opening,1), view(question,2,'assistant'),
    loss === 'answer' ? view(answer,3) : user(answer,3)].map(r => ({ ...r, timestamp: date }))
}
