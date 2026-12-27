import type { History } from '../history.js'
import { exclude, ref, type Row } from '../row.js'

// Resolve one selected linear lineage. Neither a filename timestamp nor the
// order of the selection establishes which of several leaves is active.
function recover(group: History[], asOf: number): History | undefined {
  const versions = new Map<string, History>()
  const copies: [History,History][] = []
  const next = new Map<string, History>()
  let root: History | undefined
  for (const file of group) {
    const name = file.rollout
    const header = file.rows[0]!
    const base = header.base
    if (!name || name.thread !== file.thread || file.expected !== group.length ||
        header.o.profile !== 'paginated' || header.o.disposition !== 'context' || header.forked ||
        header.o.clock.write === undefined || header.o.clock.write > asOf) return
    const id = name.version ?? name.thread
    const prior = versions.get(id)
    if (prior) {
      if (file.unterminated !== prior.unterminated || file.rows.length !== prior.rows.length ||
          file.rows.some((r,i) => !r.signature || r.signature !== prior.rows[i]!.signature)) return
      copies.push([file,prior])
      continue
    }
    versions.set(id, file)
    if (name.version) {
      if (!base || next.has(base.id)) return
      next.set(base.id, file)
    } else {
      if (root || base !== undefined) return
      root = file
    }
    const start = base?.end ?? 0
    if (file.rows.some((r,i) => r.o.ordinal !== start + i || r.o.disposition === 'invalid' ||
      r.o.reasons.includes('order_uncertain') || r.o.reasons.includes('unknown_record'))) return
  }
  if (!root) return
  const chain: { file: History; keep: number; child?: Row }[] = []
  let file = root
  for (;;) {
    const child = next.get(file.rollout!.version ?? file.thread!)
    if (!child) {
      chain.push({ file, keep:file.rows.length })
      break
    }
    const header = child.rows[0]!
    const base = header.base!
    const keep = base.end - file.rows[0]!.o.ordinal!
    if (keep < 1 || keep > file.rows.length || (keep === file.rows.length && file.unterminated)) return
    const last = file.rows[keep - 1]!
    if (last.offset + last.length + 1 !== base.offset) return
    chain.push({ file, keep, child:header })
    file = child
  }
  if (chain.length !== versions.size) return
  for (const [copy,original] of copies) {
    for (const [i,row] of copy.rows.entries()) {
      if (row.o.disposition !== 'context' && row.o.disposition !== 'candidate') continue
      row.o.disposition = 'duplicate'
      row.o.reasons.push('repeated_identity')
      row.link('duplicate',original.rows[i])
    }
  }

  // Mutate only after every edge checks out. Retain original file/row refs
  // for delivery while resolving identities and rollbacks in logical order.
  const rows: Row[] = []
  for (const { file, keep, child } of chain) {
    for (let i = 0; i < keep; i++) rows.push(file.rows[i]!)
    if (!child) continue
    child.o.reasons = child.o.reasons.filter(r => r !== 'missing_parent')
    const link = child.o.links.find(l => l.kind === 'inheritance')!
    link.state = 'confirmed'
    link.target = ref(file.rows[keep-1]!.o)
    for (const old of file.rows.slice(keep)) {
      exclude(old.o, 'withdrawn')
      old.link('withdrawal',child)
    }
  }
  return { thread:root.thread, rows }
}

export function* recoverVersions(files: History[], asOf: number) {
  const groups = new Map<string, History[]>()
  for (const file of files) {
    if (!file.thread || file.rows[0]?.o.source !== 'codex') {
      yield file
      continue
    }
    const group = groups.get(file.thread) ?? []
    group.push(file)
    groups.set(file.thread, group)
  }
  for (const group of groups.values()) {
    if (!group.some(f => f.expected || f.rows[0]?.base !== undefined)) {
      yield* group
      continue
    }
    const restored = recover(group, asOf)
    if (restored) yield restored
    else for (const f of group) for (const r of f.rows) exclude(r.o, 'unresolved_version')
  }
}
