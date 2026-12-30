import { reviewFile } from '../reader/review.js'
import { isDeepStrictEqual } from 'node:util'
import { rolloutName, versionCounts } from '../adapters/codex/filename.js'
import { randomUUID } from 'node:crypto'
import type { Source } from '../contracts/index.js'
import type { Report, Progress } from './coverage.js'
import { discover, roots, type Candidate, type Entry, type Location } from './discovery.js'
import { picker, type Picker } from './picker.js'
import { AnalysisRunner } from './runner.js'
import { coverageLimits, maxSelectionBytes } from '../reader/limits.js'
import { resolveDates, type Dates } from './scope.js'

export type Action =
  | { action: 'remove'; source: Source }
  | { action: 'find'; mode?: Scope['purpose']; source: Source; kind: Location; recursive: boolean; terminal: boolean }
  | { action: 'review' | 'reviewHighlights' | 'reviewStyle'; ids: string[]; dates: Dates }
  | { action: 'start' | 'startHighlights' | 'startStyle'; grant: string }
  | { action: 'status' | 'cancel' | 'home' | 'exit' | 'rescan' | 'edit' | 'touch' | 'ping' }
export type Reply = {
  mode?: Scope['purpose']
  files?: Candidate[]
  dates?: Dates
  rescanned?: { grown:number; skipped:number }
  repeated?: number
  skipped?: number
  selected?: string[]
  grant?: string
  progress?: Progress
  report?: Report
  warn?: boolean
  error?: 'busy' | 'invalid' | 'limit' | 'oversize' | 'unavailable' | 'terminal' | 'failed' | 'cancelled' | 'changed'
}
type Scope = { purpose: 'coverage' | 'highlights' | 'style'; grant: string; ids: string[]; dates: Dates; run: ReturnType<typeof resolveDates> }
export class Session {
  private retry = new Set<string>()
  private entries: Entry[] = []
  private scope: Scope | undefined
  private current: AbortController | undefined
  private progress: Progress | undefined
  private result: Reply | undefined
  private runner = new AnalysisRunner()
  private fallback = ''
  private mode: Scope['purpose'] | undefined
  private dates: Dates | undefined
  constructor(private locations = roots(), private pick: Picker = picker, private now = Date.now) {}

  clear() {
    this.current?.abort()
    this.scope = this.result = this.progress = this.dates = undefined
    this.mode = undefined
    this.retry.clear()
    this.entries = []
    this.fallback = ''
  }
  private list() {
    return { files: this.entries.map(e => e.meta), ...(this.dates ? { dates: this.dates } : {}) }
  }
  private async find(a: Extract<Action, {action: 'find'}>): Promise<Reply> {
    const { kind, source, recursive, terminal } = a
    if ((source !== 'claude' && source !== 'codex') || !['standard','files','folder'].includes(kind) ||
        typeof recursive !== 'boolean' || typeof terminal !== 'boolean' || (recursive && kind !== 'folder')) throw Error()
    if (a.mode !== undefined && a.mode !== 'style' && a.mode !== 'highlights' && a.mode !== 'coverage') throw Error()
    const route = source + kind + recursive
    if (terminal && this.fallback !== route) throw Error()
    this.fallback = ''
    const task = this.current = new AbortController()
    try {
      const paths = kind === 'standard' ? [this.locations[source]] : await this.pick({ kind, terminal }, task.signal)
      task.signal.throwIfAborted()
      if (!paths) {
        if (!terminal) this.fallback = route
        return { error: terminal ? 'terminal' : 'unavailable' }
      }
      if (!paths.length) return { error: 'cancelled' }
      const found = await discover(source, kind, paths, recursive, task.signal)
      task.signal.throwIfAborted()
      const known = new Map(this.entries.map(e => [e.reviewed.identity, e]))
      const byPath = new Map(this.entries.map(e => [e.path, e]))
      const additions: Entry[] = []
      const replacements = new Map<Entry, Entry>()
      const selected: string[] = []
      for (const entry of found.entries) {
        const prior = byPath.get(entry.path)
        const owner = known.get(entry.reviewed.identity)
        if (owner && owner !== prior) continue
        if (!prior) additions.push(entry)
        else if (kind === 'files' && prior.meta.source === source) {
          // Only an explicit re-pick can refresh the snapshot. Retire the old ID on change.
          const next = !prior.meta.stale && isDeepStrictEqual(prior.reviewed, entry.reviewed)
            ? { ...prior, meta: { ...prior.meta, checked: true } } : entry
          replacements.set(prior, next)
          selected.push(next.meta.id)
        }
      }
      if (this.entries.length + additions.length > 4096) return { error: 'limit' }
      this.mode = a.mode
      this.entries = this.entries.map(e => replacements.get(e) ?? e).concat(additions)
      return { ...this.list(), selected,
        repeated: found.entries.length - additions.length - selected.length,
        skipped: found.skipped + found.entries.length - additions.length - selected.length }
    } catch (e) {
      return { error: task.signal.aborted ? 'cancelled' : e instanceof Error && e.message === 'limit' ? 'limit' : 'failed' }
    } finally { this.current = undefined }
  }

  // Recheck only the previous grant's paths, never a directory. A replacement
  // or changed parent requires an explicit pick, even at the same location.
  private rescan(): Reply {
    if (this.result?.report?.status !== 'style' || !this.result.report.changed || !this.retry.size) throw Error()
    let grown = 0, skipped = 0
    this.entries = this.entries.map(entry => {
      if (!this.retry.has(entry.meta.id)) return entry
      const { reviewed:old, meta } = entry
      try {
        const reviewed = reviewFile(entry.path)
        if (reviewed.identity === old.identity && reviewed.ancestors === old.ancestors) {
          if (reviewed.size > old.size) grown++
          const { stale, ...current } = meta
          return { ...entry, reviewed, meta:{ ...current, bytes:reviewed.size, id:randomUUID(), checked:true } }
        }
      } catch { /* Unavailable paths remain unchecked. */ }
      skipped++
      return { ...entry, meta:{ ...meta, checked:false, stale:true } }
    })
    this.retry.clear()
    this.result = undefined
    return { ...this.list(), rescanned:{grown,skipped} }
  }

  async handle(a: Action): Promise<Reply> {
    if (a.action === 'home' || a.action === 'exit') { this.clear(); return {} }
    if (a.action === 'cancel') { this.current?.abort(); this.scope = undefined; return {} }
    if (a.action === 'touch' || a.action === 'ping') return {}
    if (a.action === 'status') {
      if (this.progress) return { progress: this.progress, ...(this.mode && { mode:this.mode }) }
      return this.result ?? (this.current ? { error: 'busy' } : { ...this.list(), ...(this.mode && { mode:this.mode }) })
    }
    if (this.current) return { error: 'busy' }
    const scope = this.scope
    this.scope = undefined
    if (a.action === 'rescan') return this.rescan()
    if (a.action === 'edit') { this.retry.clear(); this.result = undefined; return this.list() }
    if (this.result) throw Error()
    if (a.action === 'remove') {
      if (a.source !== 'claude' && a.source !== 'codex') throw Error()
      this.fallback = ''
      this.entries = this.entries.filter(e => e.meta.source !== a.source)
      return this.list()
    }
    if (a.action === 'find') return this.find(a)
    if (a.action === 'review' || a.action === 'reviewHighlights' || a.action === 'reviewStyle') {
      const { ids, dates } = a
      if (!Array.isArray(ids) || !ids.length || ids.length > coverageLimits.files || new Set(ids).size !== ids.length ||
          !ids.every(id => this.entries.some(e => e.meta.id === id && !e.meta.stale))) throw Error()
      const selected = new Set(ids)
      const bytes = this.entries.reduce((sum, e) => sum + (selected.has(e.meta.id) ? e.reviewed.size : 0), 0)
      if (bytes > maxSelectionBytes) return { error: 'oversize' }
      const run = resolveDates(dates, this.now())
      const { period, zone, from, through } = dates
      if (run.from !== from || run.through !== through) return { error: 'changed' }
      this.dates = { period, zone, from, through }
      for (const { meta } of this.entries) meta.checked = selected.has(meta.id)
      this.scope = { purpose: a.action === 'reviewStyle' ? 'style' : a.action === 'review' ? 'coverage' : 'highlights', grant: randomUUID(), dates: this.dates, ids, run }
      return { grant: this.scope.grant }
    }
    if ((a.action !== 'start' && a.action !== 'startHighlights' && a.action !== 'startStyle') || !scope || scope.grant !== a.grant ||
        scope.purpose !== (a.action === 'startStyle' ? 'style' : a.action === 'start' ? 'coverage' : 'highlights')) throw Error()
    const run = resolveDates(scope.dates, this.now())
    if (run.from !== scope.run.from || run.through !== scope.run.through) return { error: 'changed' }
    const versions = versionCounts(this.entries.map(e => e.meta))
    const selection = scope.ids.map(id => {
      const { path, meta, reviewed } = this.entries.find(e => e.meta.id === id)!
      const name = meta.source === 'codex' && rolloutName(meta.name)
      const expectedVersions = name && versions.get(name.thread)
      return { path, source: meta.source, reviewed, ...(expectedVersions && { expectedVersions }) }
    })
    const task = this.current = new AbortController()
    this.progress = { stage: 'checking', file: 1, total: selection.length }
    void this.runner.start({ selection, run, purpose: scope.purpose }, task.signal, p => { this.progress = p }).then(report => {
      if (!task.signal.aborted) {
        if (report.status === 'style' && report.changedFiles) {
          // Reader file numbers refer to the reviewed selection, not discovery order.
          this.retry = new Set(scope.ids)
          const stale = new Set(report.changedFiles.map(n => scope.ids[n-1]))
          for (const entry of this.entries) {
            if (stale.has(entry.meta.id)) entry.meta = { ...entry.meta, checked:false, stale:true }
          }
          delete report.changedFiles
        }
        this.result = report.status === 'style' || report.status === 'highlights' || report.status === 'coverage' || report.status === 'interrupted' || report.status === 'unavailable'
          ? { report } : { error: 'failed' }
      }
      this.progress = this.current = undefined
    })
    return { progress: this.progress }
  }
}
