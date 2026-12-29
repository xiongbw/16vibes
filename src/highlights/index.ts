import type { Run, Source } from '../contracts/index.js'
import { scanHighlights, type Input, type ScanProgress } from '../reader/index.js'
import { prefer, shortlist, type Card, type Scene } from './cards.js'
import { detector } from './detect.js'

export type HighlightsReport = {
  status: 'highlights'
  state: 'complete' | 'partial' | 'empty' | 'incomplete' | 'limit'
  cards: Card[]
  more: Card[]
  gap?: 'records' | 'history' | 'both'
}

export function highlights(selection: readonly Input[], run: Run, progress?: (p: ScanProgress) => void): HighlightsReport {
  const members = new Map<number, number | undefined>()
  const scenes = new Map<number, Scene>()
  let current = detector(), file = 0, hasInput = false
  const batch = scanHighlights(selection, run, {
    record(o, length) {
      if (file !== o.file) { file = o.file; current = detector() }
      if (o.disposition === 'candidate' && o.clock.day) hasInput = true
      current.record(o,length)
    },
    member(id, group) {
      members.set(id,group)
      const scene = current.result()
      if (file === id && scene) scenes.set(id,scene)
    }
  },progress)

  const status = 'highlights'
  const blocked: HighlightsReport = { status, state:'incomplete', cards:[], more:[] }
  if (batch.status === 'interrupted') return batch.limit ? { ...blocked, state:'limit' } : blocked
  // One damaged copy can invalidate the representative chosen during deduplication.
  // If its history cannot be identified, withhold the entire affected source.
  const unknown = new Set<Source>(), excluded = new Set<number>()
  let records = false, history = false
  for (const f of batch.files) {
    if (f.status === 'skipped' && f.reasons.includes('repeated_selection')) continue
    if (f.status !== 'verified' || f.verification !== 'matched' || !members.has(f.file)) return blocked
    const group = members.get(f.file)
    const { rows, reasons } = f.coverage
    const bad = !!(rows.invalid || rows.unsupported)
    const conflict = !!(reasons.unresolved_version || reasons.ambiguous_history ||
      reasons.identity_conflict || reasons.order_uncertain)
    const missing = !group && !f.reasons.includes('empty_file')
    records ||= bad
    history ||= conflict || missing
    if (missing) unknown.add(f.source)
    if (group && (bad || conflict)) excluded.add(group)
  }
  const pool = new Map<number,Scene>()
  for (const f of batch.files) {
    const group = members.get(f.file), scene = scenes.get(f.file)
    if (group && scene && !unknown.has(f.source) && !excluded.has(group))
      pool.set(group,prefer(pool.get(group),scene))
  }
  const result = shortlist([...pool.values()],records || history)
  if (records || history) return { status, state:'partial', ...result,
    gap:records ? history ? 'both' : 'records' : 'history' }
  return { status, state:hasInput || result.cards.length ? 'complete' : 'empty', ...result }
}
