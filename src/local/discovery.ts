import { rolloutName } from '../adapters/codex/filename.js'
import { opendir } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'
import type { Source } from '../contracts/index.js'
import { checkPath, directory, reviewFile, type Review } from '../reader/review.js'

export type Candidate = { id: string; name: string; source: Source; bytes: number; standard: boolean; checked: boolean; stale?: true }
export type Entry = { meta: Candidate; path: string; reviewed: Review }
export type Location = 'standard' | 'files' | 'folder'
export function roots() {
  return {
    claude: join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), 'projects'),
    codex: join(process.env.CODEX_HOME || join(homedir(), '.codex'), 'sessions')
  }
}
const uuid = '[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}'
const names = {
  claude: new RegExp('^' + uuid + '\\.jsonl$', 'i'),
  codex: new RegExp('^rollout-\\d{4}-\\d\\d-\\d\\dT\\d\\d-\\d\\d-\\d\\d-' + uuid + '(?:-' + uuid + ')?\\.jsonl$', 'i')
}
const standardFolders = { claude: [/.+/], codex: [/^\d{4}$/, /^\d{2}$/, /^\d{2}$/] }

export async function discover(source: Source, kind: Location, paths: string[], recursive: boolean, signal: AbortSignal) {
  let skipped = 0, examined = 0
  const entries: Entry[] = []
  const seen = new Set<string>()
  const budget = () => {
    signal.throwIfAborted()
    if (++examined > 20000 || entries.length > 4096) throw Error('limit')
  }
  function add(path: string) {
    const name = basename(path)
    if (!name.endsWith('.jsonl') || /^(?:history\.jsonl$|agent-)/i.test(name)) { skipped++; return }
    try {
      const reviewed = reviewFile(path)
      if (seen.has(reviewed.identity)) { skipped++; return }
      seen.add(reviewed.identity)
      const standard = names[source].test(name) || source === 'codex' && !!rolloutName(name)
      entries.push({ path, reviewed, meta: { id: randomUUID(), name, source, bytes: reviewed.size,
        standard, checked: standard || kind === 'files' } })
    } catch { skipped++ }
  }
  async function walk(path: string, depth: number) {
    budget()
    let handle, key
    try {
      key = directory(path)
      handle = await opendir(path)
    } catch { skipped++; return }
    const level = kind === 'standard' ? standardFolders[source][depth] : undefined
    for await (const item of handle) {
      budget()
      if (item.isSymbolicLink() || /^subagents$/i.test(item.name)) { skipped++; continue }
      const next = join(path, item.name)
      if (item.isDirectory()) {
        if (level?.test(item.name) || kind === 'folder' && recursive) {
          if (depth >= 12) throw Error('limit')
          await walk(next, depth + 1)
        }
      } else if (!level && item.name.endsWith('.jsonl')) add(next)
    }
    if (directory(path) !== key) throw Error('changed')
  }
  for (const path of paths) {
    budget()
    checkPath(path)
    if (kind === 'files') add(path)
    else await walk(path, 0)
  }
  budget()
  entries.sort((a, b) => Number(b.meta.standard) - Number(a.meta.standard) || a.meta.name.localeCompare(b.meta.name))
  return { entries, skipped }
}
