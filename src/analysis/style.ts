import type { Observation, Run } from '../contracts/index.js'
import { role } from '../reader/dialogue.js'
import { scanStyle, type Input, type ScanProgress } from '../reader/index.js'
import { verifiedGroups } from '../reader/verified.js'
import { aggregateStyle, sessionStyle } from '../scoring/style.js'

function history() {
  const lengths: (number | undefined)[] = []
  const calls = new Set<number>()
  let pairs = 0, uncertain = false
  function record(o: Observation, length?: number, unpairedSearch?: boolean) {
    if (o.disposition !== 'candidate' && o.disposition !== 'context') return
    if (unpairedSearch) uncertain = true
    const k = role(o)
    if (k === 'U') lengths.push(length)
    if (k === 'C') calls.add(o.row)
    else if (k === 'R') {
      const target = o.links.find(l => l.kind === 'call' && l.state === 'confirmed')?.target
      if (!target || target.file !== o.file || !calls.delete(target.row)) uncertain = true
      else pairs++
    } else if (o.fragments.some(f => f.kind === 'call' || f.kind === 'result')) uncertain = true
  }
  return { record, finish: () => lengths.length ?
    sessionStyle(lengths, uncertain || calls.size ? undefined : pairs) : undefined }
}

export function styleReport(selection: readonly Input[], run: Run, progress?: (p: ScanProgress) => void) {
  const members = new Map<number,number | undefined>()
  const repeated = new Set<number>(), groups = new Set<number>()
  const codes = new Map<number,string>()
  let current = history()
  const batch = scanStyle(selection,run,{
    record: (o,length,search) => current.record(o,length,search),
    member(file,group) {
      members.set(file,group)
      if (group && groups.has(group)) repeated.add(group)
      if (group) groups.add(group)
      const code = current.finish()
      if (code) codes.set(file,code)
      current = history()
    }
  },progress)
  const status = 'style' as const
  const verified = batch.status === 'complete' && verifiedGroups(batch.files,members)
  const votes = []
  let skipped = 0
  if (verified) for (const file of batch.files) {
    if (file.reasons.includes('repeated_selection')) continue
    const group = verified.eligible(file)
    if (!group || repeated.has(group)) { skipped++; continue }
    const code = codes.get(file.file)
    if (code) votes.push({ source:file.source, code })
  }
  return { status, blocked: !verified, skipped, sessions:votes.length, ...aggregateStyle(votes) }
}
export type StyleReport = ReturnType<typeof styleReport>
