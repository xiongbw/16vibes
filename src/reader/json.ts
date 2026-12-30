import { isUtf8 } from 'node:buffer'
import type { Limits, Reason } from '../contracts/index.js'

// Offsets include the quotes. Only decode small structural tokens during projection.
// The input buffer belongs to the current line and is never stored in an observation.
export class Token {
  constructor(readonly start: number, readonly end: number) {}
  decode(bytes: Buffer): string {
    return JSON.parse(bytes.toString('utf8', this.start, this.end)) as string
  }
}
export type Value = Token | number | boolean | null | Value[] | Fields
export interface Fields { [key: string]: Value }
export function fields(v: Value | undefined): Fields | undefined {
  return v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Token) ? v : undefined
}
export function label(bytes: Buffer, v: Value | undefined) {
  if (!(v instanceof Token) || v.end - v.start > 512) return undefined
  return v.decode(bytes) || undefined
}
export class Gap {
  constructor(readonly reason: Reason) {}
}
function invalid(): never { throw new Gap('invalid_json') }

export function parse(bytes: Buffer, limits: Limits, fileStart = false): Value {
  if (!isUtf8(bytes)) throw new Gap('invalid_utf8')
  // Keep offsets relative to the original bytes for the verified body reread.
  const start = fileStart && bytes[0] === 239 && bytes[1] === 187 && bytes[2] === 191 ? 3 : 0
  let i = start
  let remaining = limits.values
  let build = false
  const space = () => {
    while (bytes[i] === 32 || bytes[i] === 9 || bytes[i] === 13 || bytes[i] === 10) i++
  }
  function string() {
    const start = i
    if (bytes[i++] !== 34) invalid()
    while (i < bytes.length) {
      const c = bytes[i++]!
      if (c === 34) return new Token(start, i)
      if (c < 32) invalid()
      if (c !== 92) continue
      const escape = bytes[i++]
      if (escape === 117) {
        for (let n = 0; n < 4; n++) {
          const h = bytes[i++] ?? 0
          if (!(h >= 48 && h <= 57 || h >= 65 && h <= 70 || h >= 97 && h <= 102)) invalid()
        }
      } else if (!escape || ![34, 47, 92, 98, 102, 110, 114, 116].includes(escape)) invalid()
    }
    return invalid()
  }
  function value(depth: number): Value {
    space()
    if (--remaining < 0) throw new Gap('structure_limit')
    const c = bytes[i]
    if (c === 34) return string()
    if (c !== 91 && c !== 123) {
      const start = i
      while (i < bytes.length && ![9, 10, 13, 32, 44, 93, 125].includes(bytes[i]!)) i++
      const literal = bytes.toString('utf8', start, i)
      if (literal === 'true') return true
      if (literal === 'false') return false
      if (literal === 'null') return null
      if (!/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(literal)) invalid()
      return Number(literal)
    }
    if (depth >= limits.depth) throw new Gap('depth_limit')
    const object = c === 123
    const end = object ? 125 : 93
    const node: Fields | Value[] | null = !build ? null : object ? Object.create(null) : []
    i++
    space()
    if (bytes[i] !== end) {
      for (;;) {
        if (object) {
          space()
          const key = string()
          space()
          if (bytes[i++] !== 58) invalid()
          const child = value(depth + 1)
          if (node) {
            const name = key.decode(bytes)
            if (Object.hasOwn(node, name)) throw new Gap('duplicate_key')
            const record = node as Fields
            record[name] = child
          }
        } else {
          const child = value(depth + 1)
          if (node) (node as Value[]).push(child)
        }
        space()
        if (bytes[i] === end) break
        if (bytes[i++] !== 44) invalid()
      }
    }
    i++
    return node
  }

  // Validate syntax and both limits before allocating containers or decoding keys.
  value(0)
  space()
  if (i !== bytes.length) invalid()
  i = start
  remaining = limits.values
  build = true
  return value(0)
}
