import { verifyReview, type Review } from './review.js'
import { type BigIntStats, constants, openSync, fstatSync, lstatSync, readSync, closeSync } from 'node:fs'
import { createHash } from 'node:crypto'
import type { Limits, RunLimit } from '../contracts/index.js'
import { Gap } from './json.js'
import { defaults, coverageLimits } from './limits.js'
export { defaults }

export class Stop extends Error {
  constructor(readonly limit?: RunLimit) { super() }
}
export class Budget {
  readonly limits: Limits
  private bytes = 0
  private units = 0
  private retained = 0
  constructor(options: Partial<Limits> = {}, grouped = false) {
    const ceiling = grouped ? coverageLimits : defaults
    this.limits = { ...ceiling, ...options }
    for (const k of Object.keys(defaults) as (keyof Limits)[]) {
      const n = this.limits[k]
      if (!Number.isSafeInteger(n) || n < 1 || n > ceiling[k]) throw new Stop()
    }
  }
  charge(n: number) {
    if ((this.units += n) > this.limits.units || (this.retained += n) > defaults.units) throw new Stop('units')
  }
  releaseGroup() {
    this.retained = 0
  }
  read(fd: number, buffer: Buffer, size: number, offset: number) {
    if ((this.bytes += size) > this.limits.readBytes) throw new Stop('readBytes')
    let done = 0
    while (done < size) {
      const n = readSync(fd, buffer, done, size - done, offset + done)
      if (!n) throw new Gap('file_changed')
      done += n
    }
  }
}

export function digest(data: Buffer) {
  return createHash('sha256').update(data).digest('hex')
}

export class Extent {
  private readonly initial: BigIntStats
  private hash = ''
  constructor(private path: string, private budget: Budget, private reviewed?: Review) {
    this.initial = this.snapshot()
    if (reviewed) this.atPath(() => verifyReview(path, this.initial, reviewed))
    if (!this.initial.isFile() || this.initial.size > BigInt(Number.MAX_SAFE_INTEGER)) throw new Gap('out_of_scope')
  }
  // A reviewed path existed at selection time. Losing it invalidates that selection.
  private atPath<T>(read: () => T): T {
    try { return read() } catch (e) {
      if (this.reviewed && e instanceof Error && 'code' in e &&
          (e.code === 'ENOENT' || e.code === 'ENOTDIR')) throw new Gap('file_changed')
      throw e
    }
  }
  private snapshot() {
    return this.atPath(() => lstatSync(this.path, { bigint: true }))
  }
  private check(current: typeof this.initial) {
    const s = this.initial
    if (!current.isFile() || current.dev !== s.dev || current.ino !== s.ino ||
        current.birthtimeNs !== s.birthtimeNs || current.size < s.size) throw new Gap('file_changed')
    return current.size > s.size
  }
  private withFile<T>(work: (fd: number) => T) {
    const fd = this.atPath(() => openSync(this.path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK))
    try {
      const stat = fstatSync(fd, { bigint: true })
      const review = this.reviewed
      if (review) this.atPath(() => verifyReview(this.path, stat, review))
      this.check(stat)
      return work(fd)
    } finally { closeSync(fd) }
  }

  scan(accept?: (bytes: Buffer | null, offset: number, tail: boolean) => void) {
    return this.withFile(fd => {
      const hash = createHash('sha256')
      const chunk = Buffer.allocUnsafe(64 * 1024)
      const size = Number(this.initial.size)
      const max = this.budget.limits.lineBytes
      let line = Buffer.allocUnsafe(accept ? Math.min(size, max, chunk.length) : 0)
      let used = 0, start = 0
      const emit = (tail: boolean) => {
        accept!(used > max ? null : line.subarray(0, used), start, tail)
        start += used + 1
        used = 0
      }
      for (let pos = 0; pos < size; pos += chunk.length) {
        const n = Math.min(chunk.length, size - pos)
        this.budget.read(fd, chunk, n, pos)
        const data = chunk.subarray(0, n)
        hash.update(data)
        if (!accept) continue
        let i = 0
        while (i < n) {
          const newline = data.indexOf(10, i)
          const end = newline < 0 ? n : newline
          const needed = used + end - i
          if (needed <= max) {
            if (needed > line.length) {
              const grown = Buffer.allocUnsafe(Math.min(size, max, Math.max(needed, line.length * 2)))
              line.copy(grown, 0, 0, used)
              line = grown
            }
            data.copy(line, used, i, end)
          }
          used += end - i
          if (newline >= 0) emit(false)
          i = end + 1
        }
      }
      if (used) emit(true)
      const sum = hash.digest('hex')
      // The verification pass may also project records. It cannot replace the first digest.
      if (accept && !this.hash) this.hash = sum
      else if (sum !== this.hash) throw new Gap('file_changed')
      return this.check(this.snapshot())
    })
  }

  visit(offset: number, length: number, expected: string, accept: (line: Buffer) => void) {
    const line = Buffer.allocUnsafe(length)
    try {
      this.withFile(fd => {
        this.budget.read(fd, line, length, offset)
        if (digest(line) !== expected) throw new Gap('file_changed')
        this.check(this.snapshot())
      })
    } catch (e) {
      if (e instanceof Stop || e instanceof Gap) throw e
      throw new Gap('verification_failed')
    }
    accept(line)
  }
}
