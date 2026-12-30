import type { FileResult } from '../contracts/index.js'

export function noDialogue(file: FileResult) {
  const { rows, reasons } = file.coverage
  return file.reasons.includes('empty_file') || (file.source === 'claude' && rows.excluded > 0 &&
    reasons.metadata === rows.excluded && !rows.invalid && !rows.unsupported &&
    !rows.candidate && !rows.context && !rows.duplicate)
}

export function verifiedGroups(files: FileResult[], members: Map<number, number | undefined>, disputed: ReadonlySet<number>) {
  // One damaged copy can invalidate the representative chosen during deduplication.
  // Unlinked rows cannot vote or invalidate an unrelated history.
  const excluded = new Set(disputed)
  let records = false, history = disputed.size > 0
  for (const f of files) {
    if (f.status === 'skipped' && f.reasons.includes('repeated_selection')) continue
    if (f.status !== 'verified' || f.verification !== 'matched' || !members.has(f.file)) return
    const group = members.get(f.file)
    const { rows, reasons } = f.coverage
    const bad = !!(rows.invalid || rows.unsupported)
    const conflict = !!(reasons.unresolved_version || reasons.ambiguous_history ||
      reasons.identity_conflict || reasons.order_uncertain)
    const missing = !group && !noDialogue(f)
    records ||= bad
    history ||= conflict || missing
    if (group && (bad || conflict)) excluded.add(group)
  }
  return { records, history, eligible(file: FileResult) {
    const group = members.get(file.file)
    if (group && !excluded.has(group)) return group
  } }
}
