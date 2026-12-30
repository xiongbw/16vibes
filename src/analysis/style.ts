import type { Observation, Run } from '../contracts/index.js'
import { role } from '../reader/dialogue.js'
import { scanStyle, type Input, type ScanProgress } from '../reader/index.js'
import { noDialogue, verifiedGroups } from '../reader/verified.js'
import { aggregateStyle, sessionStyle } from '../scoring/style.js'

function history() {
  const lengths: (number | undefined)[] = []
  const calls = new Set<number>()
  let pairs = 0, uncertain = false
  function record(o: Observation, length?: number, opaqueTool?: boolean) {
    if (o.disposition !== 'candidate' && o.disposition !== 'context') return
    if (opaqueTool) uncertain = true
    const k = role(o)
    if (k === 'U') lengths.push(length)
    if (k === 'C') calls.add(o.row)
    else if (k === 'R') {
      const target = o.links.find(l => l.kind === 'call' && l.state === 'confirmed')?.target
      if (!target || target.file !== o.file || !calls.delete(target.row)) uncertain = true
      else pairs++
    } else if (o.fragments.some(f => f.kind === 'call' || f.kind === 'result')) uncertain = true
  }
  return { record, count: () => lengths.length, finish: () => lengths.length ?
    sessionStyle(lengths, uncertain || calls.size ? undefined : pairs) : undefined }
}

export function styleReport(selection: readonly Input[], run: Run, progress?: (p: ScanProgress) => void) {
  const disputed = new Set<number>()
  const members = new Map<number,number | undefined>()
  const repeated = new Set<number>(), groups = new Set<number>()
  const codes = new Map<number,string>()
  const outside = new Set<number>(), single = new Set<number>()

  let current = history()
  const batch = scanStyle(selection,run,{
    disputed,
    record(o,length,opaqueTool) {
      if (o.reasons.includes('outside_window') && o.reasons.includes('unknown_origin') &&
          o.fragments.some(f => f.kind === 'text' && f.origin === 'native')) outside.add(o.file)
      current.record(o,length,opaqueTool)
    },
    member(file,group) {
      members.set(file,group)
      if (group && groups.has(group)) repeated.add(group)
      if (group) groups.add(group)
      const code = current.finish()
      if (code) codes.set(file,code)
      if (current.count() === 1) single.add(file)
      current = history()
    }
  },progress)
  const status = 'style' as const
  const verified = batch.status === 'complete' && verifiedGroups(batch.files,members,disputed)
  const votes = []
  const counts = () => ({ selected:0, contributing:0, withheld:0, empty:0, duplicate:0, outside:0, subagent:0, single:0,
    damaged:0, unsupported:0, unidentified:0, versions:0, uncertain:0 })
  const sources = { claude:counts(), codex:counts() }
  if (verified) for (const file of batch.files) {
    const tally = sources[file.source]
    tally.selected++
    if (file.reasons.includes('repeated_selection')) { tally.duplicate++; continue }
    const group = verified.eligible(file)
    const member = members.get(file.file)
    const { rows, reasons } = file.coverage
    if (!group || repeated.has(group)) {
      // Exactly one primary reason per withheld file. Metadata and empty files
      // have no dialogue to verify and belong in the no-input bucket.
      if (rows.invalid) tally.damaged++
      else if (rows.unsupported) tally.unsupported++
      else if (reasons.unresolved_version || (member && repeated.has(member))) tally.versions++
      else if (member || reasons.ambiguous_history || reasons.identity_conflict || reasons.order_uncertain) tally.uncertain++
      else if (noDialogue(file)) { tally.empty++; continue }
      else tally.unidentified++
      tally.withheld++
      continue
    }
    const code = codes.get(file.file)
    if (!code) {
      tally.empty++
      if (rows.excluded && reasons.subagent === rows.excluded && !rows.context &&
          !rows.candidate && !rows.duplicate) tally.subagent++
      else if (outside.has(file.file)) tally.outside++
      continue
    }
    if (single.has(file.file)) tally.single++
    tally.contributing++
    votes.push({ source:file.source, code })
  }
  const changedFiles = batch.files.filter(f => f.reasons.includes('file_changed')).map(f => f.file)
  return { status, blocked: !verified, sources, sessions:votes.length, ...aggregateStyle(votes),
    ...(changedFiles.length && { changed:true, changedFiles }) }
}
export type StyleReport = ReturnType<typeof styleReport>
