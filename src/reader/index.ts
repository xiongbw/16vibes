import { rolloutName, versionCounts } from '../adapters/codex/filename.js'
import { basename, resolve as absolute } from 'node:path'
import type { BatchResult, Coverage, FileResult, Observation, Reason, Ref, Run, RunLimit, Selection } from '../contracts/index.js'
import { Claude } from '../adapters/claude/index.js'
import { Codex } from '../adapters/codex/index.js'
import { resolve, type History } from '../adapters/history.js'
import { Row, add, exclude, invalid, ref } from '../adapters/row.js'
import { dialogueWindows, measure } from './dialogue.js'
import { calendar, instant } from './calendar.js'
import { Budget, digest, Extent, Stop } from './extent.js'
import type { Review } from './review.js'
import { identity } from './identity.js'
import { diagnose, type Counters } from './diagnostics.js'
import { fields, Gap, label, parse, type Fields } from './json.js'

export type ScanProgress =
  | { stage: 'checking' | 'verifying'; file: number; total: number }
  | { stage: 'resolving' | 'evaluating' }

export type Input = Selection & { reviewed?: Review; expectedVersions?: number }

interface Hooks {
  progress?: ((p: ScanProgress) => void) | undefined
  // Internal test seam for deterministic concurrent writer scenarios.
  beforeVerify?: (file: number) => void
  observation?: (o: Observation) => void
  // Local, synchronous and provisional. Neither an attribution nor an export.
  text?: (row: Ref, position: number, value: string) => void
}
interface Pending extends History {
  result: FileResult
  extent?: Extent
}

function empty(): Coverage {
  return { rows: { candidate: 0, context: 0, duplicate: 0, excluded: 0, invalid: 0, unsupported: 0 },
    fragments: 0, links: 0, reasons: {} }
}
function count(c: Coverage, o: Observation) {
  c.rows[o.disposition]++
  c.fragments += o.fragments.length
  c.links += o.links.length
  for (const reason of o.reasons) c.reasons[reason] = (c.reasons[reason] ?? 0) + 1
}

function skip({ path, source }: Selection, selected: Set<string>, seen: Set<string>): Reason | undefined {
  if (seen.has(path)) return 'repeated_selection'
  seen.add(path)
  const name = basename(path)
  const lower = name.toLowerCase()
  if (lower === 'history.jsonl' || path.toLowerCase().split(/[\\/]/).includes('subagents') || lower.startsWith('agent-')) {
    return 'out_of_scope'
  }
  if (source === 'codex' && name.endsWith('.jsonl.zst')) {
    const sibling = path.slice(0, -4)
    return /^rollout-\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-[\da-f-]{36}(?:-[\da-f-]{36})?\.jsonl\.zst$/i.test(name)
      && selected.has(sibling) ? 'unused_sibling' : 'unsupported_compression'
  }
  if (!name.endsWith('.jsonl')) return 'out_of_scope'
}

function reject(result: FileResult, e: unknown, failure: Reason) {
  if (e instanceof Stop) throw e
  if (!(e instanceof Gap) && !(e instanceof Error && 'code' in e)) throw e
  result.status = 'rejected'
  result.verification = 'failed'
  result.reasons.push(e instanceof Gap ? e.reason : failure)
}

// First pass for aggregate reports only. Let the adapter establish the thread,
// including late Claude headers. No file names, timestamps or text heuristics.
function inventory(p: Pending, input: Input, budget: Budget, probe: Budget) {
  const adapter = input.source === 'claude' ? new Claude() : new Codex()
  let line = 0
  try {
    p.extent = new Extent(input.path, budget, input.reviewed)
    p.extent.scan((bytes, offset) => {
      line++
      if (adapter.thread || (line > 1 && adapter instanceof Codex)) {
        probe.charge(1)
        return
      }
      const row = new Row(p.result.file, line, input.source, adapter.profile, offset, bytes?.length ?? 0, probe)
      if (!bytes) return
      try {
        const data = fields(parse(bytes, budget.limits, offset === 0))
        if (data) adapter.read(row, data, bytes)
      } catch (e) {
        if (!(e instanceof Gap)) throw e
      }
    })
    p.thread = adapter.thread
  } catch (e) {
    reject(p.result, e, 'unreadable')
  }
  probe.releaseGroup()
}

function read(p: Pending, input: Input, budget: Budget, hooks: Hooks, total: number, dispute?: (thread: string) => void, diagnostics?: Counters) {
  const { result, rows } = p
  const adapter = input.source === 'claude' ?
    new Claude(diagnostics && (key => { diagnostics[key]++ })) : new Codex()
  result.profile = adapter.profile
  const indexed = !!p.extent
  const expected = p.thread
  let failure: Reason = indexed ? 'verification_failed' : 'unreadable'
  try {
    p.extent ??= new Extent(input.path, budget, input.reviewed)
    let appended = p.extent.scan((bytes, offset, tail) => {
      const r = new Row(result.file, rows.length + 1, input.source, adapter.profile, offset, bytes?.length ?? 0, budget)
      let data: Fields | undefined
      try {
        if (!bytes) throw new Gap('size_limit')
        data = fields(parse(bytes, budget.limits, offset === 0))
        if (!data) throw new Gap('invalid_shape')
        r.signature = digest(bytes)
        r.identity = identity(input.source, data, bytes)
        const time = instant(label(bytes, data.timestamp))
        if (time !== undefined) {
          r.o.clock = input.source === 'claude' ? { basis: 'candidate', instant: time }
            : { basis: 'write', instant: time, write: time }
        }
        adapter.read(r, data, bytes)
        if (dispute && (r.o.disposition === 'invalid' || r.o.disposition === 'unsupported')) {
          const hint = input.source === 'claude' ? data.sessionId :
            label(bytes,data.type) === 'session_meta' ? fields(data.payload)?.id : fields(data.payload)?.thread_id
          const thread = label(bytes,hint)
          if (thread && thread !== expected) dispute(thread)
        }
        result.profile = adapter.profile
      } catch (e) {
        if (!(e instanceof Gap)) throw e
        invalid(r.o, tail && ['invalid_json','invalid_utf8'].includes(e.reason) ? 'unparsed_tail' : e.reason)
      }
      if (diagnostics) diagnose(diagnostics,r.o,data,bytes,!!r.opaqueTool)
      if (tail) p.unterminated = true
      rows.push(r)
    })
    p.thread = adapter.thread
    if (adapter instanceof Codex) adapter.finish(rows)
    if (indexed) {
      if (expected !== adapter.thread) throw Error('inconsistent_thread')
    } else {
      failure = 'verification_failed'
      hooks.progress?.({ stage: 'verifying', file: result.file, total })
      hooks.beforeVerify?.(result.file)
      appended = p.extent.scan()
    }
    result.verification = appended ? 'appended' : 'matched'
    result.status = 'verified'
    if (!rows.length) result.reasons.push('empty_file')
  } catch (e) {
    reject(result, e, failure)
  }
}

interface Metrics {
  diagnostics?: (file: number) => Counters
  style?: true
  disputed?: Set<number>
  record: (o: Observation, length: number | undefined, opaqueTool?: Row['opaqueTool']) => void
  member: (file: number, group: number | undefined) => void
}

function deliver(p: Pending, inside: ReturnType<typeof calendar>, hooks: Hooks, metrics?: Metrics) {
  const flags = metrics && dialogueWindows(p.rows, inside, metrics.style)
  for (const [i,r] of p.rows.entries()) {
    let length: number | undefined
    const o = r.o
    if (o.disposition === 'candidate' || o.disposition === 'context') {
      const inWindow = flags ? !!flags[i] : inside(o.clock)
      if (o.clock.basis === 'candidate' || o.clock.basis === 'unknown') add(o, 'date_unresolved')
      if (!inWindow && o.clock.instant !== undefined) exclude(o, 'outside_window')
      if (inWindow && !o.reasons.includes('order_uncertain') && r.bodies.size && (hooks.text || r.ranges.size || flags?.[i] === 2)) {
        p.extent!.visit(r.offset, r.length, r.signature, bytes => {
          if (flags?.[i] === 2) { length = measure(r, bytes); return }
          for (const [n, token] of r.bodies) {
            const body = token.decode(bytes)
            const ranges = r.ranges.get(n)
            if (ranges) {
              const encoded = Buffer.from(body)
              const boundary = (i: number) => i <= encoded.length && ((encoded[i] ?? 0) & 0xc0) !== 0x80
              o.fragments[n]!.spans = ranges.filter(([a,b]) => boundary(a) && boundary(b))
              if (o.fragments[n]!.spans!.length !== ranges.length) add(o, 'invalid_span')
            }
            hooks.text?.(ref(o), n, body)
          }
        })
      }
    }
    o.reasons.sort()
    if (metrics) metrics.record(structuredClone(o), length, r.opaqueTool)
    if (hooks.observation) hooks.observation(structuredClone(o))
  }
}

function finishGroup(group: Pending[], asOf: number, inside: ReturnType<typeof calendar>, hooks: Hooks, coverage: Coverage, metrics?: Metrics) {
  const verified = group.filter(p => p.result.status === 'verified')
  if (verified.length) {
    hooks.progress?.({ stage: 'resolving' })
    resolve(verified, asOf)
    hooks.progress?.({ stage: 'evaluating' })
  }
  for (const p of verified) {
    try {
      deliver(p, inside, hooks, metrics)
      const known = p.thread && (!p.rollout || p.rollout.thread === p.thread)
      metrics?.member(p.result.file, known ? group[0]!.result.file : undefined)
    } catch (e) {
      if (!(e instanceof Gap)) throw e
      p.result.status = 'rejected'
      p.result.verification = 'failed'
      p.result.reasons.push(e.reason)
      // A late change after cross-file resolution can invalidate a previously
      // delivered common prefix. Never commit a partial interpretation.
      if (verified.some(other => other !== p && other.thread === p.thread &&
          other.result.source === p.result.source)) throw e
    }
  }
  for (const p of group) {
    for (const { o } of p.rows) {
      count(p.result.coverage, o)
      if (p.result.status === 'verified') count(coverage, o)
    }
    p.rows = []
  }
}

// The batch is the sole commit point. Consumers must discard provisional callbacks
// on interruption. M2 normalizes observations only and emits no behavior events.
export function scan(selection: readonly Input[], run: Run, hooks: Hooks = {}): BatchResult {
  return batch(selection, run, hooks, false)
}

// Only commutative per-file reductions may observe groups out of selection order.
// Keep the ordered observation/text API above for consumers that need row order.
export function scanCoverage(selection: readonly Input[], run: Run, hooks: Omit<Hooks, 'text'>): BatchResult {
  return batch(selection, run, hooks, true)
}

// Keep length access separate from diagnostics and the highlights grant.
export function scanStyle(selection: readonly Input[], run: Run, metrics: Omit<Metrics, 'style'>,
  progress?: Hooks['progress']) {
  return batch(selection, run, { progress }, true, { ...metrics, style: true })
}

// Internal, provisional measurements for separately authorized highlights only.
export function scanHighlights(selection: readonly Input[], run: Run, metrics: Omit<Metrics, 'style'>,
  progress?: Hooks['progress']) {
  return batch(selection, run, { progress }, true, metrics)
}

function batch(selection: readonly Input[], run: Run, hooks: Hooks, grouped: boolean, metrics?: Metrics): BatchResult {
  const files: Pending[] = []
  const base = { type: 'batch_result' as const, selected: selection.length, files: [] as FileResult[], coverage: empty() }
  let limit: RunLimit | undefined
  let stopped: 'run_limit' | 'incomplete_verification' | undefined
  try {
    const budget = new Budget(run.limits, grouped)
    // Count inventory work separately so even streams of malformed rows are
    // bounded. All actual reads (including inventory) use the same budget.
    const probe = new Budget(run.limits, grouped)
    const groups = new Map<string, Pending[]>()
    if (selection.length > budget.limits.files) throw new Stop('files')
    if (!selection.every(s => (s.source === 'codex' || s.source === 'claude') &&
        typeof s.path === 'string' && s.path.length > 0)) throw new Error('invalid_selection')
    const asOf = run.asOf
    const inside = calendar(run)
    const inputs = selection.map(s => ({ ...s, path: absolute(s.path) }))
    const selected = new Set(inputs.filter(s => s.source === 'codex').map(s => s.path))
    const versions = versionCounts(Array.from(selected, path => ({ source:'codex', name:basename(path) })))
    // Count selected names before verification. A failed or unreadable
    // selection is not an unchecked file.
    const selectedCounts = new Map<string, number>()
    for (const path of selected) {
      const name = rolloutName(basename(path))
      if (name) selectedCounts.set(name.thread, (selectedCounts.get(name.thread) ?? 0) + 1)
    }
    const seen = new Set<string>()
    for (const input of inputs) {
      const result: FileResult = { type: 'file_result', file: files.length + 1, source: input.source,
        profile: 'unknown', status: 'skipped', verification: 'not_checked', coverage: empty(), reasons: [] }
      const p: Pending = { result, rows: [], thread: undefined }
      files.push(p)
      hooks.progress?.({ stage: 'checking', file: result.file, total: inputs.length })
      const reason = skip(input, selected, seen)
      if (reason) result.reasons.push(reason)
      else {
        if (input.source === 'codex') {
          const name = rolloutName(basename(input.path))
          if (name) {
            p.rollout = name
            p.expected = input.expectedVersions ?? versions.get(name.thread) ?? 0
            p.unchecked = p.expected > (selectedCounts.get(name.thread) ?? 0)
          }
        }
        if (!grouped) {
          read(p, input, budget, hooks, inputs.length)
          continue
        }
        inventory(p, input, budget, probe)
        if (result.status === 'rejected') continue
        const key = p.thread ? input.source + ':' + p.thread : 'unknown:' + result.file
        const members = groups.get(key) ?? []
        members.push(p)
        groups.set(key, members)
      }
    }
    let position = 0
    const total = Array.from(groups.values()).reduce((n,group) => n + group.length, 0)
    for (const group of grouped ? groups.values() : [files]) {
      if (grouped) {
        for (const p of group) {
          hooks.progress?.({ stage: 'verifying', file: ++position, total })
          hooks.beforeVerify?.(p.result.file)
          const input = inputs[p.result.file - 1]!
          // A hint can veto a related group, never establish membership or a vote.
          const dispute = (thread: string) => {
            const related = groups.get(input.source + ':' + thread)
            if (related) metrics?.disputed?.add(related[0]!.result.file)
          }
          read(p, input, budget, hooks, total, metrics ? dispute : undefined, metrics?.diagnostics?.(p.result.file))
          if (metrics && p.rollout && p.rollout.thread !== p.thread) {
            dispute(p.rollout.thread)
            if (p.thread) dispute(p.thread)
          }
          if (metrics && !p.thread && input.source === 'claude' &&
              p.rows.some(r => r.o.disposition === 'invalid' || r.o.disposition === 'unsupported')) {
            dispute(basename(input.path,'.jsonl').toLowerCase())
          }
        }
      }
      finishGroup(group, asOf, inside, hooks, base.coverage, metrics)
      budget.releaseGroup()
    }
  } catch (e) {
    if (e instanceof Stop) limit = e.limit
    base.coverage = empty()
    stopped = e instanceof Stop ? 'run_limit' : 'incomplete_verification'
  }
  for (const { result, rows } of files) {
    if (result.status === 'skipped' && !result.reasons.length) {
      result.status = 'rejected'
      result.verification = 'failed'
      result.reasons.push(stopped ?? 'incomplete_verification')
    }
    for (const { o } of rows) count(result.coverage, o)
    base.files.push(result)
  }
  if (stopped) return { ...base, status: 'interrupted', reason: stopped, ...(limit && { limit }),
    action: stopped === 'run_limit' ? 'narrow_selection' : 'retry' }
  return { ...base, status: 'complete', evidence: [] }
}
