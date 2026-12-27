import { lstatSync, type BigIntStats } from 'node:fs'
import { dirname, isAbsolute, normalize } from 'node:path'
import { Gap } from './json.js'

export type Review = { ancestors: string; identity: string; size: number; modified: bigint; changed: bigint }
const identity = (s: BigIntStats) => [s.dev, s.ino, s.birthtimeNs].join(':')

export function checkPath(path: string) {
  if (!isAbsolute(path) || path !== normalize(path) || /[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(path)
    || path.split(/[\\/]/).some(p => /^subagents$/i.test(p))
    || process.platform === 'win32' && (!/^[a-z]:\\/i.test(path) || path.slice(2).includes(':') || /[ .](?:\\|$)/.test(path))) {
    throw new Gap('out_of_scope')
  }
}

export function directory(path: string): string {
  checkPath(path)
  const parent = dirname(path)
  const chain = parent === path ? '' : directory(parent)
  const stat = lstatSync(path, { bigint: true })
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Gap('out_of_scope')
  return chain + '/' + identity(stat)
}

export function reviewFile(path: string): Review {
  checkPath(path)
  const ancestors = directory(dirname(path))
  const s = lstatSync(path, { bigint: true })
  if (!s.isFile() || !s.ino || s.nlink !== 1n || s.size > BigInt(Number.MAX_SAFE_INTEGER)) throw new Gap('out_of_scope')
  return { ancestors, identity: identity(s), size: Number(s.size), modified: s.mtimeNs, changed: s.ctimeNs }
}

export function verifyReview(path: string, stat: BigIntStats, review: Review) {
  if (directory(dirname(path)) !== review.ancestors || identity(stat) !== review.identity ||
      !stat.isFile() || stat.nlink !== 1n || stat.size !== BigInt(review.size) ||
      stat.mtimeNs !== review.modified || stat.ctimeNs !== review.changed) throw new Gap('file_changed')
}
