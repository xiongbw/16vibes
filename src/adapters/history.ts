import { add, calls, exclude, type Row } from './row.js'
import { recoverVersions } from './codex/versions.js'
import type { rolloutName } from './codex/filename.js'
import { chains } from './claude/index.js'

export interface History {
  thread: string | undefined
  rows: Row[]
  rollout?: NonNullable<ReturnType<typeof rolloutName>>
  expected?: number
  unchecked?: boolean
  unterminated?: boolean
}

function identities(rows: Row[]) {
  const groups = new Map<string, Row[]>()
  for (const r of rows) {
    if (!r.key) continue
    const group = groups.get(r.key) ?? []
    group.push(r)
    groups.set(r.key, group)
  }
  for (const group of groups.values()) {
    if (group.length === 1) continue
    const first = group[0]!
    // A fork cutoff can change origin even when all message fields match.
    if (group.every(r => r.identity === first.identity && r.o.disposition === first.o.disposition &&
        r.o.clock.basis === first.o.clock.basis)) {
      for (const copy of group.slice(1)) {
        copy.o.disposition = 'duplicate'
        add(copy.o, 'repeated_identity')
        copy.link('duplicate', first)
      }
    } else {
      for (const variant of group) {
        exclude(variant.o, 'identity_conflict')
        variant.link('duplicate', undefined, undefined, true)
      }
    }
  }
}

// Require explicit start/end pairs around user turns. Steers within a turn do
// not advance the rollback count. A gap prevents proof across that boundary.
function turns(rows: Row[], asOf: number) {
  const anchors = new Map<string, Row>()
  const started = new Set<string>()
  const stack: Row[][] = []
  let active: Row[] | undefined
  let unresolvedThrough = -1
  let lastEnd = -1
  for (const [i, r] of rows.entries()) {
    const o = r.o
    // Ordinal-free streams can still have complete physical turns. A hole or
    // a change of numbering inside a sequence breaks proof across that edge.
    const previous = rows[i - 1]?.o.ordinal
    const expected = previous === undefined ? undefined : previous + 1
    if (o.ordinal !== expected) {
      stack.length = 0
      active = undefined
    }
    if (o.disposition === 'duplicate') continue
    if (r.turn) {
      if (r.action === 'start') {
        if (started.has(r.turn)) {
          r.link('turn', undefined, undefined, true)
          add(o, 'ambiguous_history')
          stack.length = 0
          active = undefined
          continue
        }
        started.add(r.turn)
      }
      if (!anchors.has(r.turn)) anchors.set(r.turn, r)
      r.link('turn', anchors.get(r.turn))
    }
    if (r.action === 'abort') {
      // Interruption is neither a withdrawal nor proof of a completed turn.
      if (active && r.turn && r.turn !== active[0]?.turn) add(o,'ambiguous_history')
      stack.length = 0
      active = undefined
      lastEnd = -1
    } else if (r.action === 'rollback') {
      if (o.clock.write !== undefined && o.clock.write > asOf) continue
      if (!r.rollback || active || r.rollback > stack.length || lastEnd !== i - 1 ||
          o.clock.write === undefined || o.reasons.includes('order_uncertain')) {
        add(o, 'ambiguous_history')
        unresolvedThrough = i
        stack.length = 0
      } else {
        for (const turn of stack.splice(-r.rollback)) {
          for (const old of turn) {
            exclude(old.o, 'withdrawn')
            old.link('withdrawal', r)
          }
        }
      }
      active = undefined
      lastEnd = i
    } else if (o.disposition === 'invalid' || o.disposition === 'unsupported'
      || o.reasons.some(reason => ['identity_conflict','order_uncertain','inherited','summary'].includes(reason))) {
      stack.length = 0
      active = undefined
    } else if (!active && lastEnd === i - 1 && r.base && o.disposition === 'context' &&
        o.links.some(link => link.kind === 'inheritance' && link.state === 'confirmed')) {
      // The resolver already verified this header against the retained prefix.
      // It introduces no user turn and cannot bridge a missing turn boundary.
      lastEnd = i
    } else if (!active && o.reasons.includes('metadata') && lastEnd === i - 1 &&
        (!r.turn || r.turn === stack.at(-1)?.[0]?.turn)) {
      // Verified accounting after a turn is not a new turn. Ordinal gaps
      // and conflicting turn IDs must still prevent a rollback across it.
      lastEnd = i
    } else if (r.action === 'start') {
      if (active || lastEnd !== i - 1) stack.length = 0
      active = [r]
    } else if (active && (!r.turn || r.turn === active[0]?.turn)) {
      active.push(r)
      if (r.action === 'end') {
        if (active.some(row => row.action === 'input')) stack.push(active)
        else stack.length = 0
        active = undefined
        lastEnd = i
      }
    } else {
      stack.length = 0
      active = undefined
    }
  }
  for (let i = 0; i < unresolvedThrough; i++) {
    const o = rows[i]!.o
    if (!o.reasons.includes('withdrawn')) exclude(o, 'ambiguous_history')
  }
}

export function resolve(files: History[], asOf: number) {
  const threads = new Map<string, Row[][]>()
  for (const { thread, rows } of recoverVersions(files, asOf)) {
    if (!thread || !rows.length) continue
    identities(rows)
    const source = rows[0]!.o.source
    if (source === 'claude') chains(rows)
    else turns(rows, asOf)
    calls(rows)
    const key = source + ':' + thread
    const group = threads.get(key) ?? []
    group.push(rows)
    threads.set(key, group)
  }
  for (const variants of threads.values()) {
    if (variants.length < 2) continue
    // Keep a provably common physical prefix only, including its retained state.
    const base = variants[0]!
    let n = 0
    for (; n < base.length; n++) {
      const a = base[n]!
      if (!a.identity || !variants.every(rows => rows[n]?.identity === a.identity &&
        rows[n]?.o.ordinal === a.o.ordinal &&
        rows[n]?.o.disposition === a.o.disposition &&
        rows[n]?.o.reasons.join() === a.o.reasons.join())) break
      for (const rows of variants.slice(1)) {
        const copy = rows[n]!
        if (copy.o.disposition === 'candidate' || copy.o.disposition === 'context') {
          copy.o.disposition = 'duplicate'
          add(copy.o, 'repeated_identity')
          copy.link('duplicate', a)
        }
      }
    }
    for (const rows of variants) {
      for (const r of rows.slice(n)) exclude(r.o, 'ambiguous_history')
    }
  }
}
