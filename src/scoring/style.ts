// One vote per verified history and axis. Abstentions count toward coverage only.
export const dimensions = [['S','L'],['F','B'],['E','V'],['D','T']] as const

export function sessionStyle(lengths: readonly (number | undefined)[], pairs?: number) {
  const n = lengths.length
  const span = !n ? '?' : n <= 4 ? 'S' : n >= 8 ? 'L' : '?'
  const tools = n < 4 || pairs === undefined ? '?' : pairs === 0 ? 'D' : pairs >= n ? 'T' : '?'
  const rest = lengths.slice(1)
  const first = lengths[0]
  if (n < 3 || rest.some(v => !v)) return span + '??' + tools
  const sorted = (rest as number[]).slice().sort((a,b) => a-b)
  const median = (sorted[Math.floor(n/2)-1]! + sorted[Math.floor((n-1)/2)]!) / 2
  const front = !first ? '?' : first >= 2*median ? 'F' : median >= 2*first ? 'B' : '?'
  let even = 0, varied = 0
  for (let i=1; i<rest.length; i++) {
    const a = rest[i-1]!, b = rest[i]!
    const ratio = Math.max(a,b) / Math.min(a,b)
    if (ratio <= 1.5) even++
    if (ratio >= 3) varied++
  }
  const rhythm = n < 4 ? '?' : even*2 > n-2 ? 'E' : varied*2 > n-2 ? 'V' : '?'
  return span + front + rhythm + tools
}

export function aggregateStyle(votes: { source: string; code: string }[]) {
  const minimumClear = Math.max(3,Math.ceil(votes.length/2))
  const axes = dimensions.map(([a,b],i) => {
    const count = (pole: string) => votes.filter(v => v.code[i] === pole).length
    const left = count(a), right = count(b)
    const winner = left > right ? a : b
    const bySource = new Map<string,number>()
    for (const {code,source} of votes) {
      const delta = code[i] === '?' ? 0 : code[i] === winner ? 1 : -1
      bySource.set(source,(bySource.get(source) ?? 0) + delta)
    }
    const conflict = [...bySource.values()].some(n => n < 0) && [...bySource.values()].some(n => n > 0)
    const clear = left + right
    const enough = clear >= minimumClear && 3*Math.max(left,right) >= 2*clear
    return { left, right, conflict, pole: enough && !conflict ? winner : '?' }
  })
  return { minimumClear, axes, code: axes.map(a => a.pole).join('') }
}
