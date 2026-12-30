import { verifiedGroups } from '../reader/verified.js'
import type { Run } from '../contracts/index.js'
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
  const disputed = new Set<number>()
  const members = new Map<number, number | undefined>()
  const scenes = new Map<number, Scene>()
  const inputs = new Set<number>()
  let current = detector(), file = 0
  const batch = scanHighlights(selection, run, {
    disputed,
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
  const verified = verifiedGroups(batch.files,members,disputed)
  if (!verified) return blocked
  const { records, history } = verified
  let verifiedHistory = false, hasInput = false
  const pool = new Map<number,Scene>()
  for (const f of batch.files) {
    const group = verified.eligible(f), scene = scenes.get(f.file)
    if (!group) continue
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
