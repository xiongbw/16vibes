import type { Clock, Run } from '../contracts/index.js'

export function instant(value: string | undefined) {
  if (!value || !/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value)) return
  const n = Date.parse(value)
  if (Number.isFinite(n) && validDay(value.slice(0, 10))) return n
}
export function validDay(day: string) {
  return /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day))
    && new Date(day).toISOString().startsWith(day)
}

export function windowFor(run: Run) {
  const asOf = run.asOf
  const fmt = new Intl.DateTimeFormat('sv-SE', {
    timeZone: run.zone, year: 'numeric', month: '2-digit', day: '2-digit'
  })
  const day = (n: number) => fmt.format(n)
  const today = day(asOf)
  const through = run.through ?? today
  // Shift a calendar label in UTC, never subtract 89 absolute days from the run clock.
  const from = run.from ?? new Date(Date.parse(today) - 89 * 86400000).toISOString().slice(0, 10)
  if (!validDay(through) || from !== 'all' && (!validDay(from) || from > through)) {
    throw new RangeError('invalid_window')
  }
  const inside = (clock: Clock) => {
    if (clock.instant === undefined || clock.basis === 'unknown' || clock.basis === 'copy') return false
    const date = day(clock.instant)
    clock.day = date
    return clock.instant <= asOf && (from === 'all' || date >= from) && date <= through
  }
  return { inside, window: { asOf: new Date(asOf).toISOString(), zone: fmt.resolvedOptions().timeZone, from, through } }
}

export function calendar(run: Run) {
  return windowFor(run).inside
}
