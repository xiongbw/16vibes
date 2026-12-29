import type { Run, Source } from '../contracts/index.js'
import { scanHighlights, type Input, type ScanProgress } from '../reader/index.js'
import { prefer, shortlist, type Card, type Scene } from './cards.js'
import { detector } from './detect.js'
import { dailyPairs, type DailyCard } from './daily.js'

export type Highlight = Card | DailyCard
export type HighlightsReport = {
  status: 'highlights'
  state: 'complete' | 'partial' | 'empty' | 'incomplete' | 'limit'
  cards: Highlight[]
  more: Card[]
  quietReason?: 'withheld' | 'noInputs' | 'noMatch'
  gap?: 'records' | 'history' | 'both'
}

export function highlights(selection: readonly Input[], run: Run, progress?: (p: ScanProgress) => void): HighlightsReport {
  const daily = dailyPairs()
  const groups = new Set<number>()
  let multipleVersions = false
  const members = new Map<number, number | undefined>()
  const scenes = new Map<number, Scene>()
  const inputs = new Set<number>()
  let current = detector(), file = 0
  const batch = scanHighlights(selection, run, {
    record(o, length) {
      if (file !== o.file) { file = o.file; current = detector() }
      if (o.disposition === 'candidate' && o.clock.day) inputs.add(o.file)
      current.record(o,length)
      daily.record(o)
    },
    member(id, group) {
      members.set(id,group)
      if (group) {
        if (groups.has(group)) multipleVersions = true
        groups.add(group)
      }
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
    // A title/tag-only Claude file cannot contain a competing dialogue copy.
    const metadataOnly = f.source === 'claude' && rows.excluded > 0 &&
      reasons.metadata === rows.excluded && !bad && !rows.candidate && !rows.context && !rows.duplicate
    const missing = !group && !metadataOnly && !f.reasons.includes('empty_file')
    records ||= bad
    history ||= conflict || missing
    if (missing) unknown.add(f.source)
    if (group && (bad || conflict)) excluded.add(group)
  }
  let verifiedHistory = false, hasInput = false
  const pool = new Map<number,Scene>()
  for (const f of batch.files) {
    const group = members.get(f.file), scene = scenes.get(f.file)
    if (!group || unknown.has(f.source) || excluded.has(group)) continue
    verifiedHistory = true
    hasInput ||= inputs.has(f.file)
    if (scene) pool.set(group,prefer(pool.get(group),scene))
  }
  const result = shortlist([...pool.values()],records || history)
  if (records || history) {
    const report: HighlightsReport = { status, state:'partial', ...result,
      gap:records ? history ? 'both' : 'records' : 'history' }
    if (!result.cards.length)
      report.quietReason = !verifiedHistory ? 'withheld' : hasInput ? 'noMatch' : 'noInputs'
    return report
  }
  // Provisional totals cannot be disentangled across versions or partial runs.
  if (!result.cards.length && !multipleVersions) {
    const card = daily.latest()
    if (card) return { status, state:'complete', cards:[card], more:[] }
  }
  return { status, state:hasInput || result.cards.length ? 'complete' : 'empty', ...result }
}
