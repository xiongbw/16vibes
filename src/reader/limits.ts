import type { Limits } from '../contracts/index.js'

export const defaults: Readonly<Limits> = {
  lineBytes: 4 * 1024 ** 2, depth: 64, values: 65536,
  files: 256, readBytes: 256 * 1024 ** 2, units: 100000
}

// The report reader can release unrelated histories between verification groups.
export const coverageLimits: Readonly<Limits> = { ...defaults, lineBytes: 16 * 1024 ** 2, readBytes: 2 * 1024 ** 3, units: 1_000_000 }

// Full verification scans each file twice. Optional span checks can consume more.
export const maxSelectionBytes = Math.floor(coverageLimits.readBytes / 2)
