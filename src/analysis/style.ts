import type { Observation, Run } from '../contracts/index.js'
import type { Row } from '../adapters/row.js'
import { counters, type Counters } from '../reader/diagnostics.js'
import { role } from '../reader/dialogue.js'
import { scanStyle, type Input, type ScanProgress } from '../reader/index.js'
import { noDialogue, verifiedGroups } from '../reader/verified.js'
import { aggregateStyle, sessionStyle } from '../scoring/style.js'

function history() {
  const lengths: (number | undefined)[] = []
  const calls = new Set<number>()
  const outsideCalls = new Set<number>(), outsideResults = new Set<number>()
  const gaps = new Set<'missingCall'|'missingResult'|'windowPair'|'ambiguousPair'>()
  const activity = new Set<'opaqueSearch'|'opaqueCompletion'|'opaqueBlock'|'opaqueUndated'>()
  let pairs = 0, uncertain = false, opaque = false, unknown = false
  function record(o: Observation, length?: number, opaqueTool?: Row['opaqueTool']) {
    const link = o.links.find(l => l.kind === 'call')
    const target = link?.state === 'confirmed' && link.target?.file === o.file ? link.target : undefined
    if (o.reasons.includes('outside_window')) {
      if (o.fragments.some(f => f.kind === 'call')) outsideCalls.add(o.row)
      if (target) outsideResults.add(target.row)
    }
    if (o.disposition !== 'candidate' && o.disposition !== 'context') return
    if (opaqueTool) {
      opaque = true
      if (!o.clock.day || opaqueTool === 'unscopedItem') unknown = true
      activity.add(!o.clock.day ? 'opaqueUndated' : opaqueTool === 'searchActivity' ? 'opaqueSearch' :
        opaqueTool === 'externalBlock' ? 'opaqueBlock' : 'opaqueCompletion')
    }
    if (o.reasons.includes('unknown_block')) {
      unknown = true
      activity.add('opaqueBlock')
    }
    const k = role(o)
    if (k === 'U') lengths.push(length)
    if (k === 'C') calls.add(o.row)
    else if (k === 'R') {
      if (target && calls.delete(target.row)) pairs++
      else {
        uncertain = true
        gaps.add(target && outsideCalls.has(target.row) ? 'windowPair' : 'ambiguousPair')
      }
    } else if (o.fragments.some(f => f.kind === 'call' || f.kind === 'result')) {
      uncertain = true
      if (o.fragments.some(f => f.kind === 'result') && link?.state === 'unresolved') gaps.add('missingCall')
      else if (target && outsideCalls.has(target.row)) gaps.add('windowPair')
      else gaps.add('ambiguousPair')
    }
  }
  return { record, finish() {
    const count = lengths.length
    const incomplete = uncertain || calls.size > 0
    for (const row of calls) gaps.add(outsideResults.has(row) ? 'windowPair' : 'missingResult')
    // Search and completion envelopes may mirror existing pairs. They can
    // disprove silence, but cannot reduce an independently proven lower bound.
    const blocked = unknown || incomplete || (opaque && pairs < count)
    const code = sessionStyle(lengths, blocked ? undefined : pairs)
    const abstention = count < 4 ? 'short' : unknown ? 'opaque' : incomplete ? 'incomplete' :
      opaque && blocked ? 'opaque' :
      code[3] === '?' ? 'sparse' : undefined
    // Classify only open votes. The scorer remains the sole decision maker.
    const distribution = code[1] !== '?' ? undefined : count < 3 ? 'distributionShort' :
      lengths.some(n => !n) ? 'distributionLength' :
      lengths.every(n => Number.isFinite(n)) ? 'distributionRatio' : 'distributionOther'
    return { count, code, abstention, pairs, activity, gaps, distribution } as const
  } }
}

export function styleReport(selection: readonly Input[], run: Run, progress?: (p: ScanProgress) => void) {
  const disputed = new Set<number>()
  const members = new Map<number,number | undefined>()
  const repeated = new Set<number>(), groups = new Set<number>()
  const results = new Map<number,ReturnType<ReturnType<typeof history>['finish']>>()
  const outside = new Set<number>()
  const diagnostics = { claude:counters(), codex:counters() }

  type Impact = Partial<Record<keyof Counters,{files:number, inputs:number}>>
  const impact: Record<'claude'|'codex',Impact> = {claude:{},codex:{}}
  const parsed = new Map<number,ReturnType<typeof counters>>()
  let current = history()
  const batch = scanStyle(selection,run,{
    disputed,
    diagnostics(file) {
      const d = counters()
      parsed.set(file,d)
      return d
    },
    record(o,length,opaqueTool) {
      if (o.disposition === 'candidate' && role(o) === 'U') {
        if (length === 0) return
        diagnostics[o.source].eligible++
      }
      if (o.reasons.includes('outside_window') && o.reasons.includes('unknown_origin') &&
          o.fragments.some(f => f.kind === 'text' && f.origin === 'native')) outside.add(o.file)
      if (opaqueTool && o.clock.day && (o.disposition === 'context' || o.disposition === 'candidate'))
        parsed.get(o.file)![opaqueTool]++
      current.record(o,length,opaqueTool)
    },
    member(file,group) {
      members.set(file,group)
      if (group && groups.has(group)) repeated.add(group)
      if (group) groups.add(group)
      results.set(file,current.finish())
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
    const d = diagnostics[file.source]
    const fileCounts = parsed.get(file.file)!
    const { count, code, abstention, pairs, activity, gaps, distribution } = results.get(file.file)!
    const addCategory = (key:keyof Counters, rows = 1) => {
      d[key] += rows
      if (key === 'candidates') return
      const affected = impact[file.source][key] ??= {files:0,inputs:0}
      affected.files++
      affected.inputs += count
    }
    for (const key of Object.keys(fileCounts) as (keyof Counters)[]) {
      if (fileCounts[key]) addCategory(key,fileCounts[key])
    }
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
    if (!count) {
      tally.empty++
      if (reasons.subagent && reasons.subagent + (reasons.metadata ?? 0) === rows.excluded && !rows.context &&
          !rows.candidate && !rows.duplicate) tally.subagent++
      else if (outside.has(file.file)) tally.outside++
      continue
    }
    d.participating += fileCounts.candidates
    d.used += count
    d.pairs += pairs
    if (distribution) addCategory(distribution)
    if (abstention) addCategory(abstention)
    for (const key of gaps) addCategory(key)
    if (abstention === 'opaque') for (const key of activity) addCategory(key)
    if (count === 1) tally.single++
    tally.contributing++
    votes.push({ source:file.source, code })
  }
  const changedFiles = batch.files.filter(f => f.reasons.includes('file_changed') || f.verification === 'appended').map(f => f.file)
  return { status, blocked: !verified, sources, sessions:votes.length, ...aggregateStyle(votes),
    ...(verified && { diagnostics, impact }),
    ...(changedFiles.length && { changed:true, changedCount:changedFiles.length, changedFiles }) }
}
export type StyleReport = ReturnType<typeof styleReport>
