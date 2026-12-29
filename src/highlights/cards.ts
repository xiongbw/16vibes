export type LengthKind = 'middle' | 'bookmark' | 'landing' | 'tie' | 'mirror' | 'balance'
export type Card =
  | { kind: LengthKind }
  | { kind: 'reprise'; pattern: number[]; peak: number }
  | { kind: 'peak' | 'dip'; counts: [number, number, number] }
  | { kind: 'cut' | 'run' | 'rally'; trace: string }
  | { kind: 'burst' | 'reverse' | 'catch'; count: number }

export type Scene = { day: string; card: Card }
const priority: Card['kind'][] = ['reprise','cut','middle','dip','bookmark','run','landing','peak','rally','reverse','burst','balance','tie','mirror','catch']
const encore = [...priority.slice(0,2), ...priority.slice(-2), ...priority.slice(2,-2)]
function family(c: Card) {
  if ('trace' in c || c.kind === 'catch') return 'rhythm'
  return 'counts' in c || 'pattern' in c || 'count' in c ? 'tools' : 'length'
}
function strength(c: Card) {
  if ('pattern' in c) return c.peak - Math.max(...c.pattern)
  if ('counts' in c) {
    const [a,b,d] = c.counts
    return Math.min(Math.abs(b-a), Math.abs(b-d))
  }
  if ('trace' in c) return c.trace.length
  return 'count' in c ? c.count : 0
}
function compare(a: Scene, b: Scene, order = priority) {
  const rank = order.indexOf(a.card.kind) - order.indexOf(b.card.kind) || strength(b.card) - strength(a.card)
  if (rank) return rank
  const x = JSON.stringify(a.card), y = JSON.stringify(b.card)
  if (x !== y) return x < y ? -1 : 1
  return a.day === b.day ? 0 : a.day > b.day ? -1 : 1
}

// Within a history, prefer structural evidence, then the most recent matching day.
export function prefer(a: Scene | undefined, b: Scene) {
  if (!a) return b
  const length = family(a.card) === 'length'
  if (length !== (family(b.card) === 'length')) return length ? b : a
  if (a.day !== b.day) return a.day > b.day ? a : b
  return compare(a,b) <= 0 ? a : b
}

function select(pool: Scene[], order = priority) {
  const first: Scene[] = [], later: Scene[] = []
  const kinds = new Set<string>(), families = new Set<string>()
  for (const scene of pool.slice().sort((a,b) => compare(a,b,order))) {
    const { card } = scene
    if (kinds.has(card.kind)) continue
    kinds.add(card.kind)
    const style = family(card)
    if (families.has(style)) {
      if (style !== 'length') later.push(scene)
    } else {
      first.push(scene)
      families.add(style)
    }
  }
  return first.concat(later).slice(0,3)
}

export function shortlist(pool: Scene[], partial: boolean) {
  const first = select(pool)
  const remaining = () => pool.filter(s => !first.some(f => f.card.kind === s.card.kind))
  const latest = (scenes: Scene[]) => scenes.map(s => s.day).sort().at(-1)
  const newest = latest(pool)
  if (newest && newest !== latest(first)) {
    const fresh = select(remaining().filter(s => s.day === newest))[0]
    // When every new-day motif is already featured, refresh a matching slot.
    const pick = fresh ?? select(pool.filter(s => s.day === newest))[0]
    if (pick) {
      const slot = first.findLastIndex(s => fresh
        ? family(s.card) === family(pick.card)
        : s.card.kind === pick.card.kind)
      if (slot >= 0) first[slot] = pick
    }
  }
  const more = partial ? [] : select(remaining(), encore)
  return { cards: first.map(s => s.card), more: more.map(s => s.card) }
}
