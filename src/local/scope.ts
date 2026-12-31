import { validDay, windowFor } from '../reader/calendar.js'

export const firstCustomDay = '2022-01-01'
export const periods = ['7','30','90','year','all','custom'] as const
export type Dates = { period: typeof periods[number]; zone: string; from: string; through: string }
export function resolveDates(dates: Dates, asOf: number) {
  const { period, zone, from, through } = dates
  if (!periods.includes(period) || typeof zone !== 'string' || !zone || zone.length > 80) throw Error()
  const today = windowFor({ asOf, zone }).window.through
  if (period === 'custom') {
    if (typeof from !== 'string' || typeof through !== 'string' || !validDay(from) || !validDay(through) ||
        from < firstCustomDay || from > through || through > today) throw Error()
    return { from, through, zone, asOf }
  }
  const first = new Date(today)
  if (period === 'year') {
    const month = first.getUTCMonth()
    first.setUTCFullYear(first.getUTCFullYear() - 1)
    if (first.getUTCMonth() === month) first.setUTCDate(first.getUTCDate() + 1)
  } else if (period !== 'all') first.setUTCDate(first.getUTCDate() + 1 - Number(period))
  return { from: period === 'all' ? 'all' : first.toISOString().slice(0, 10), through: today, zone, asOf }
}
