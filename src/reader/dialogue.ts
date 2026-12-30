import { isAscii } from 'node:buffer'
import type { Observation } from '../contracts/index.js'
import type { Row } from '../adapters/row.js'
import type { calendar } from './calendar.js'

export function follows(o: Observation, previous?: Observation) {
  return previous && previous.file === o.file && previous.row + 1 === o.row &&
    o.ordinal === (previous.ordinal === undefined ? undefined : previous.ordinal + 1) &&
    (o.source !== 'claude' || o.links.some(l => l.kind === 'parent' && l.state === 'confirmed' &&
      l.target?.file === o.file && l.target.row === previous.row))
}

export function role(o: Observation) {
  const [f] = o.fragments
  if (!o.clock.day || o.channel === 'automated' || o.codexStart || !f || o.fragments.length !== 1 ||
      f.questions || f.spans?.length || o.links.some(l => l.state !== 'confirmed') ||
      o.reasons.some(r => !['unknown_origin','write_fallback','date_unresolved'].includes(r))) return
  if (o.disposition === 'candidate' && f.kind === 'text' && f.origin === 'native') return 'U'
  if (o.disposition !== 'context') return
  if (f.kind === 'assistant') return 'A'
  if (f.kind === 'call') return 'C'
  if (f.kind === 'result') return 'R'
}

const limit = 4096
// After rollback resolution, mark in-range rows (1) and contiguous input/reply/input
// triples (2), or individual inputs (2) for style. No extra body reads for unmatched rows or other reader modes.
export function dialogueWindows(rows: Row[], inside: ReturnType<typeof calendar>, style = false) {
  const flags = new Uint8Array(rows.length)
  let prefix = ''
  for (const [i,r] of rows.entries()) {
    const { o } = r
    const token = r.bodies.get(0)
    if (!follows(o, rows[i-1]?.o)) prefix = ''
    if ((o.disposition === 'candidate' || o.disposition === 'context') && inside(o.clock)) flags[i] = 1
    const k = flags[i] && token && token.end - token.start - 2 <= limit * 6 && !r.ranges.size &&
      o.fragments[0]?.reasons.every(reason => reason === 'unknown_origin') && role(o)
    if (style) {
      if (k === 'U') flags[i] = 2
      continue
    }
    if (k === 'U') {
      if (prefix === 'UA') flags[i-2] = flags[i-1] = flags[i] = 2
      prefix = 'U'
    } else prefix = k === 'A' && prefix === 'U' ? 'UA' : ''
  }
  return flags
}

export function measure(r: Row, bytes: Buffer) {
  const token = r.bodies.get(0)!
  const raw = bytes.subarray(token.start + 1, token.end - 1)
  if (raw.length > limit && isAscii(raw) && !raw.includes(92)) return
  const body = token.decode(bytes)
  // Zero is confirmed blank. Undefined means the length could not be measured.
  if (body.length <= limit) return Array.from(body.trim()).length
}
