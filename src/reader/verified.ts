import type { FileResult, Source } from '../contracts/index.js'

export function verifiedGroups(files: FileResult[], members: Map<number, number | undefined>) {
  // One damaged copy can invalidate the representative chosen during deduplication.
  // If its history cannot be identified, withhold the entire affected source.
  const unknown = new Set<Source>(), excluded = new Set<number>()
  let records = false, history = false
  for (const f of files) {
    if (f.status === 'skipped' && f.reasons.includes('repeated_selection')) continue
    if (f.status !== 'verified' || f.verification !== 'matched' || !members.has(f.file)) return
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
  return { records, history, eligible(file: FileResult) {
    const group = members.get(file.file)
    if (group && !unknown.has(file.source) && !excluded.has(group)) return group
  } }
}
