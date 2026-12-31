import type { StyleReport } from '../analysis/style.js'
import type { HighlightsReport } from '../highlights/index.js'
import { analyze } from '../analysis/index.js'
import type { Run } from '../contracts/index.js'
import { windowFor } from '../reader/calendar.js'
import type { Input, ScanProgress } from '../reader/index.js'
import { version } from '../scoring/index.js'

// Internal input from the service after scope review. Never accept a browser path list here.
export type Job = { selection: readonly Input[]; run: Run; purpose?: 'coverage' | 'highlights' | 'style' }
export type Progress = ScanProgress | { stage: 'reporting' }

export function coverageReport({ selection, run }: Job, progress: (p: Progress) => void) {
  const { window } = windowFor(run)
  const batch = analyze(selection, run, progress)
  if (batch.status === 'interrupted') {
    return { status: 'interrupted' as const, reason: batch.reason, action: batch.action,
      ...(batch.limit && { limit: batch.limit }), selected: batch.selected, attempted: batch.files.length }
  }

  // Only finalized, verified observations can contribute to the report.
  // Keep source selection, raw observations and even the empty CLI score out of this boundary.
  const files = batch.files.map(({ file, source, profile, status, verification, reasons, coverage }) => ({
    file, source, profile, status, verification, reasons, issues: coverage.reasons
  }))
  if (!batch.observations.length) return { status: 'unavailable' as const, files }
  progress({ stage: 'reporting' })
  const observations = batch.observations.map(({ file, candidates, unknownAuthor, unresolvedDay,
    writeFallback, unresolvedAnswerFragments, starts, days }) => ({
    file, candidates, unknownAuthor, unresolvedDay, writeFallback, unresolvedAnswerFragments, starts, days
  }))
  const days = [...new Set(observations.flatMap(o => o.days))].sort()
  const candidates = observations.reduce((n, o) => n + o.candidates, 0)
  return { status: 'coverage' as const, attribution: 'unverified' as const, version, window,
    files, observations, days, candidates, rows: batch.coverage.rows, issues: batch.coverage.reasons }
}

export type CoverageReport = ReturnType<typeof coverageReport>
export type Report = CoverageReport | HighlightsReport | StyleReport
export type Message = { progress: Progress } | { report: Report }
