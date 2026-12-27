import type { Limits } from '../contracts/index.js'

export const defaults: Readonly<Limits> = {
  lineBytes: 4 * 1024 ** 2, depth: 64, values: 65536,
  files: 256, readBytes: 256 * 1024 ** 2, units: 100000
}

// Full verification scans each file twice. Optional span checks can consume more.
export const maxSelectionBytes = Math.floor(defaults.readBytes / 2)
