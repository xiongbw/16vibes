import type { Clock, Observation } from '../contracts/index.js'
import { validDay } from '../reader/calendar.js'

type Origin = 'direct' | 'unresolved' | 'machine'
export function admission(origin: Origin, clock: Clock) {
  const day = clock.day
  const basis = clock.basis
  const reasons: ('unknown_origin' | 'automation' | 'date_unresolved')[] = []
  if (origin !== 'direct') reasons.push(origin === 'machine' ? 'automation' : 'unknown_origin')
  if (!day || !validDay(day) || (basis !== 'event' && basis !== 'write')) {
    reasons.push('date_unresolved')
    return { ok: false as const, reasons }
  }
  if (origin !== 'direct') return { ok: false as const, reasons }
  return { ok: true as const, attribution: origin, day, basis }
}

// No implemented source profile verifies a human respondent. Never interpret
// a native channel or an absence of automation flags as proof of authorship.
export function sourceAdmission(o: Observation) {
  return admission(o.reasons.includes('automation') ? 'machine' : 'unresolved', o.clock)
}
