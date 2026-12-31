import { axes, type BehaviorEvent } from '../contracts/index.js'
import { scoreAxis, type Cutoff } from './axis.js'

export const version = '0.3-m3.1'

export function profile(poles: string[], balanced: boolean[]) {
  const code = poles.join('')
  const unknown = poles.indexOf('?')
  const count = poles.filter(p => p !== '?').length
  const kind: 'complete' | 'partial' | 'exploratory' = count === 4 ? 'complete' : count === 3 ? 'partial' : 'exploratory'
  const group = code.slice(0, 2).includes('?') ? null : code.slice(0, 2)
  const neighbors = kind === 'partial' && balanced[unknown]
    ? [...axes[unknown]!].map(p => code.replace('?', p)) : []
  return { kind, code, group, neighbors }
}

export function score(events: readonly BehaviorEvent[], broadAnswers: readonly number[] = [], cutoff: Cutoff = 55) {
  const results = axes.map(axis => scoreAxis(axis, events, cutoff, broadAnswers))
  return { version, cutoff, results,
    ...profile(results.map(r => r.pole), results.map(r => r.state === 'BALANCED')) }
}
