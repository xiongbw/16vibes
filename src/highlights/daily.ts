import type { Observation } from '../contracts/index.js'
import { follows, role } from '../reader/dialogue.js'

export type DailyCard =
  | { kind: 'solo' }
  | { kind: 'stairs' }
  | { kind: 'extra' | 'interlude'; outer: number; middle: number }

// Count adjacent pairs only. Calendar labels already reflect the selected zone.
export function dailyPairs() {
  const totals = new Map<number,number>()
  let input: Observation | undefined

  function record(o: Observation) {
    const k = role(o)
    if (k === 'A' && input && follows(o,input) && input.clock.day === o.clock.day &&
        input.clock.instant! <= o.clock.instant!) {
      // Compare calendar dates, not elapsed hours across a daylight saving change.
      const day = Date.parse(o.clock.day!) / 86400000
      totals.set(day,(totals.get(day) ?? 0)+1)
    }
    input = k === 'U' ? o : undefined
  }

  function latest(): DailyCard | undefined {
    let card: DailyCard | undefined, newest = -Infinity
    for (const [day,last] of totals) {
      if (day <= newest) continue
      const outer = totals.get(day-2), middle = totals.get(day-1)
      if (!outer || !middle) continue
      if (outer === 1 && middle === 1 && last === 1) card = { kind:'solo' }
      else if (outer === 1 && middle === 2 && last === 3) card = { kind:'stairs' }
      else if (outer === last && Math.abs(middle-outer) >= 2)
        card = { kind:middle > outer ? 'extra' : 'interlude', outer, middle }
      else continue
      newest = day
    }
    return card
  }
  return { record, latest }
}
