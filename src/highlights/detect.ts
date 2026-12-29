import type { Observation } from '../contracts/index.js'
import { follows, role } from '../reader/dialogue.js'
import { prefer, type Card, type LengthKind, type Scene } from './cards.js'

function contrast(a: number, b: number, c: number): LengthKind | undefined {
  if (b >= 18 && b >= 3*Math.max(a,c) && b >= 2*(a+c)) return 'middle'
  if (Math.min(a,c) >= 15 && Math.min(a,c) >= 3*b) return 'bookmark'
  if (Math.min(a,b) >= 12 && Math.min(a,b) >= 4*c) return 'landing'
  if (a === b && a >= 10 && 2*c <= a) return 'tie'
  if (a + c === b && b >= 8 && a !== c) return 'balance'
  if (a === c && a >= 5 && b >= 2*a) return 'mirror'
}

// Three adjacent phrases. Only the first beat of the middle phrase changes.
function reprise(t: number[]): Card | undefined {
  for (let n = 2; n <= 5 && 3*n <= t.length; n++) {
    const a = t.slice(-3*n,-2*n), b = t.slice(-2*n,-n), c = t.slice(-n)
    if (new Set(a).size < 2 || a.some((x,i) => x !== c[i] || (i && x !== b[i]))) continue
    if (b[0]! >= Math.max(...a)+4) return { kind:'reprise', pattern:a, peak:b[0]! }
  }
}

type Offer = (day: string, card: Card) => void

// Close a tool interval only when the following input confirms its end.
function intervals(offer: Offer) {
  const pending = new Set<number>()
  const beats: number[] = []
  let turn: number | undefined, start: number | undefined, reply = ''
  let active = false, boundary = false, count = 0
  function reset() {
    pending.clear()
    beats.length = count = 0
    turn = start = undefined
    active = boundary = false
    reply = ''
  }
  function close() {
    beats.push(count)
    if (beats.length > 15) beats.shift()
    const hit = reprise(beats)
    if (hit) offer(reply, hit)
    const [a,b,c] = beats.slice(-3)
    if (a === undefined || b === undefined || c === undefined) return
    if (b >= Math.max(a,c)+4 || b <= Math.min(a,c)-4)
      offer(reply, { kind:b > a ? 'peak' : 'dip', counts:[a,b,c] })
  }
  function step(o: Observation, k: ReturnType<typeof role>, ref?: number, call?: number) {
    if (!k && reply && ref !== undefined) {
      if (!boundary && !o.codexStart && ref === turn) { boundary = true; return }
      if (boundary && !start && o.codexStart && ref === o.row) { start = ref; return }
      return reset()
    }
    if (k === 'U') {
      if (reply && (!boundary || (start && start === ref))) close()
      else reset()
      turn = ref
      start = undefined
      boundary = false
      active = true
      count = 0
      reply = ''
    } else if (k === 'A' && active && !pending.size && !boundary &&
        (!reply || o.source === 'codex') && (ref === undefined || ref === turn)) {
      // Adjacent Codex replies need not be identical. Neither advances the input interval.
      reply = o.clock.day!
    } else if (!active || reply) reset()
    else if (k === 'C' && count + pending.size < 256) pending.add(o.row)
    else if (k === 'R' && call && pending.delete(call)) count++
    else reset()
  }
  function metadata(linked: boolean, ref?: number) {
    // Preserve only an open input-to-reply interval, never a turn boundary.
    if (!active || reply || (linked && (ref === undefined || ref !== turn))) reset()
  }
  return { step, reset, metadata }
}

function turnRef(o: Observation) {
  const [link] = o.links
  if (o.links.length === 1 && link?.kind === 'turn' && link.state === 'confirmed' &&
      link.target?.file === o.file) return link.target.row
}

// The call link identifies a row, not a particular call within it.
function annotatedCall(o: Observation) {
  return o.source === 'claude' && o.disposition === 'context' &&
    o.reasons.every(r => r === 'date_unresolved' || r === 'write_fallback') &&
    o.links.every(l => l.kind === 'parent' && l.state === 'confirmed') &&
    o.fragments.length > 1 && o.fragments.every(f => !f.questions && !f.reasons.length &&
      (f.kind === 'assistant' || f.kind === 'call')) &&
    o.fragments.filter(f => f.kind === 'call').length === 1
}

// Match a complete block of adjacent calls and returns before an assistant
// message. Keep only row numbers and never salvage a suffix of a longer run.
function reverseOrder(offer: Offer) {
  const stack: number[] = []
  let size = 0, returning = false
  function reset() {
    stack.length = size = 0
    returning = false
  }
  function step(o: Observation, k: ReturnType<typeof role>, call?: number) {
    if (k === 'C') {
      if (returning) reset()
      if (++size <= 8) stack.push(o.row)
    } else if (k === 'R') {
      returning = true
      if (!call || stack.pop() !== call) size = 0
    } else {
      if (k === 'A' && size >= 2 && size <= 8 && !stack.length)
        offer(o.clock.day!, { kind:'reverse', count:size })
      reset()
    }
  }
  return { step, reset }
}

export function detector() {
  let previous: Observation | undefined, best: Scene | undefined
  const caught = new Set<number>()
  let practice: Scene | undefined
  const offer: Offer = (day, card) => { best = prefer(best, { day, card }) }
  const tools = intervals(offer), reverse = reverseOrder(offer)
  let trace = '', pairs = 0, pending: number | undefined
  const rows: number[] = [], lengths: number[] = []
  function clearAdjacent() {
    reverse.reset()
    trace = ''
    rows.length = lengths.length = pairs = 0
    pending = undefined
  }
  function clear() {
    clearAdjacent()
    tools.reset()
  }
  function record(o: Observation, length?: number) {
    const k = role(o), day = o.clock.day, ref = turnRef(o)
    if (!follows(o,previous)) clear()
    else if (previous && day && k === 'A' && ref !== undefined && ref === turnRef(previous) &&
        role(previous) === 'U' && previous.clock.instant !== undefined && o.clock.instant !== undefined &&
        previous.clock.instant <= o.clock.instant) {
      caught.add(ref)
      if (caught.size >= 4) practice = { day, card:{ kind:'catch', count:caught.size } }
    }
    previous = o
    const [link,...others] = o.links.filter(l => l.kind === 'call')
    const call = !others.length && link?.target?.file === o.file ? link.target.row : undefined
    if (!day) return clear()
    if (!k) {
      if (annotatedCall(o)) {
        clearAdjacent()
        return tools.step(o,'C')
      }
      if (o.source === 'codex' && o.channel !== 'automated' && o.disposition === 'context' &&
          !o.fragments.length && !o.codexStart && o.reasons.length === 1 && o.reasons[0] === 'metadata') {
        clearAdjacent()
        return tools.metadata(o.links.length > 0, ref)
      }
      reverse.reset()
      // Only the rhythm trace can skip clean turn metadata. Never join length
      // or serial call windows over it. Tool intervals require a matched boundary.
      if (o.source !== 'codex' || o.channel === 'automated' || o.disposition !== 'context' ||
          o.fragments.length || o.reasons.length || ref === undefined || o.codexStart?.lineage ||
          (o.codexStart && !['missing','unset'].includes(o.codexStart.signal))) return clear()
      lengths.length = pairs = 0
      pending = undefined
      return tools.step(o,k,ref)
    }
    tools.step(o,k,ref,call)
    reverse.step(o,k,call)
    trace = (trace+k).slice(-16)
    rows.push(o.row)
    if (rows.length > 16) rows.shift()
    const cut = trace.match(/UCU{1,6}R$/)?.[0]
    if (cut && call && call === rows.at(1-cut.length)) offer(day,{ kind:'cut', trace:cut })
    const run = trace.match(/U{3,12}A$/)?.[0]
    if (run) offer(day,{ kind:'run', trace:run })
    const rally = trace.match(/(?:UA){4,8}$/)?.[0]
    if (rally) offer(day,{ kind:'rally', trace:rally })

    if (k === 'C') {
      if (pending) pairs = 0
      pending = o.row
    } else if (k === 'R' && pending && call === pending) {
      pairs++
      pending = undefined
    } else {
      if (k === 'A' && !pending && pairs >= 4) offer(day,{ kind:'burst', count:pairs })
      pending = undefined
      pairs = 0
    }

    if (!length) { lengths.length = 0; return }
    lengths.push(length)
    if (lengths.length > 3) lengths.shift()
    if (lengths.length === 3 && trace.endsWith('UAU')) {
      const kind = contrast(lengths[0]!,lengths[1]!,lengths[2]!)
      if (kind) offer(day,{ kind })
    }
  }
  return { record, result: () => best ?? practice }
}
