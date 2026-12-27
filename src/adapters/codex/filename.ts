// Discovery hint only. A suffix identifies a rollout, not the active history.
const uuid = '[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}'
const pattern = new RegExp('^rollout-\\d{4}-\\d\\d-\\d\\dT\\d\\d-\\d\\d-\\d\\d-(' + uuid + ')(?:_(' + uuid + '))?\\.jsonl$', 'i')

export function rolloutName(name: string) {
  const match = pattern.exec(name)
  if (!match) return
  return { thread: match[1]!.toLowerCase(), version: match[2]?.toLowerCase() }
}

// Count all known members, including unchecked ones. Never open a sibling.
export function versionCounts(files: { source: string; name: string }[]) {
  const counts = new Map<string, number>()
  const names = files.map(f => f.source === 'codex' ? rolloutName(f.name) : undefined)
  for (const n of names) if (n?.version) counts.set(n.thread, 0)
  for (const n of names) if (n && counts.has(n.thread)) counts.set(n.thread, counts.get(n.thread)! + 1)
  return counts
}
