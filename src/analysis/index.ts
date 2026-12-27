import type { Run, Selection, StartCounts } from '../contracts/index.js'
import { scanCoverage, type ScanProgress } from '../reader/index.js'
import { sourceAdmission } from './admission.js'

function coverage() {
  const starts: StartCounts = { exec: 0, heartbeat: 0, missing: 0, unset: 0, other: 0,
    conflict: 0, unreadable: 0, lineage: 0 }
  return { starts, candidates: 0, unknownAuthor: 0, unresolvedDay: 0, writeFallback: 0,
    unresolvedAnswerFragments: 0, days: new Set<string>() }
}

export function analyze(selection: readonly Selection[], run: Run, progress?: (p: ScanProgress) => void) {
  const provisional = new Map<number, ReturnType<typeof coverage>>()
  // No authorized positive attribution path in these profiles. Structural
  // diagnostics require no text hook, and never collect the transcript.
  const batch = scanCoverage(selection, run, {
    progress,
    observation(o) {
      const c = provisional.get(o.file) ?? coverage()
      provisional.set(o.file, c)
      if (o.disposition !== 'candidate' && o.disposition !== 'context') return
      if (o.codexStart && o.clock.day && !o.reasons.includes('order_uncertain') &&
          !o.reasons.includes('ambiguous_history')) {
        c.starts[o.codexStart.signal]++
        if (o.codexStart.lineage) c.starts.lineage++
      }
      c.unresolvedAnswerFragments += o.links.filter(l => l.kind === 'answer' && l.state !== 'confirmed').length
      if (o.disposition !== 'candidate') return
      c.candidates++
      const decision = sourceAdmission(o)
      if (!decision.ok) {
        if (decision.reasons.includes('unknown_origin')) c.unknownAuthor++
        if (decision.reasons.includes('date_unresolved')) c.unresolvedDay++
      }
      if (o.clock.day) c.days.add(o.clock.day)
      if (o.clock.basis === 'write') c.writeFallback++
    }
  })
  if (batch.status === 'interrupted') return batch
  const observations = batch.files.filter(f => f.status === 'verified').map(({ file }) => {
    const c = provisional.get(file) ?? coverage()
    return { file, ...c, days: [...c.days].sort() }
  })
  return { ...batch, observations }
}
