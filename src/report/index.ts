import type { Run, Selection } from '../contracts/index.js'
import { demo, type Demo } from '../analysis/demo.js'
import { analyze } from '../analysis/index.js'
import { windowFor } from '../reader/calendar.js'
import { score, version } from '../scoring/index.js'
import { gapEffect } from '../scoring/axis.js'
import type { Fraction } from '../scoring/fraction.js'
import { copy, label, type Language } from './copy.js'

export function transcriptReport(selection: Selection[], run: Run) {
  const { window } = windowFor(run)
  const batch = analyze(selection, run)
  const source = { mode: 'analyze' as const, window, version, attribution: 'unverified' as const,
    gapEffect: 'unknown' as const }
  if (batch.status === 'interrupted') return { ...source, batch, status: 'interrupted' as const }
  if (!batch.files.some(f => f.status === 'verified')) return { ...source, batch, status: 'unavailable' as const }
  return { ...source, batch, status: 'complete' as const, evidence: batch.evidence, score: score(batch.evidence) }
}

export function demoReport(example: Demo) {
  const result = demo(example)
  return { mode: 'demo' as const, synthetic: true, example, version, status: 'complete' as const,
    missingReview: result.opportunity
      ? gapEffect(result.opportunity.axis, result.evidence, result.opportunity.goal) : null,
    ...result, score: score(result.evidence) }
}

export type Report = ReturnType<typeof transcriptReport> | ReturnType<typeof demoReport>

function percent(q: Fraction) {
  const hundredths = (q.n * 10000n + q.d / 2n) / q.d
  return (Number(hundredths) / 100).toFixed(2) + '%'
}

export function render(report: Report, lang: Language) {
  const t = copy[lang]
  const lines = ['16Vibes · ' + (report.mode === 'demo' ? t.synthetic : t.selected), t.version + ' ' + version]
  if (report.mode === 'analyze') {
    const { batch, window } = report
    lines.push([window.from, t.through, window.through, t.zone, window.zone, t.asOf, window.asOf].join(' '),
      t.files + ' ' + batch.files.length + '/' + batch.selected, t.reasons)
    for (const file of batch.files) {
      const reasons = [...file.reasons, ...Object.entries(file.coverage.reasons).map(([r, n]) => r + '=' + n)]
      lines.push(['F' + file.file, file.source, file.profile, t[file.status], ...reasons].join(' · '))
    }
    if (batch.status === 'interrupted') return [...lines, t[batch.action], batch.reason].join('\n')
    if (report.status !== 'complete') return [...lines, t.noFiles].join('\n')
    lines.push(t.rows + ' ' + Object.values(batch.coverage.rows).reduce((a, b) => a + b, 0))
    for (const o of batch.observations) {
      lines.push(['F' + o.file, t.candidates + ' ' + o.candidates, t.unknownAuthor + ' ' + o.unknownAuthor,
        t.unresolvedDay + ' ' + o.unresolvedDay, t.writeFallback + ' ' + o.writeFallback,
        t.answers + ' ' + o.unresolvedAnswerFragments].join(' · '),
      t.days + ' ' + (o.days.join(', ') || t.none))
    }
    lines.push(t.unknown)
  }
  const s = report.score
  const title = [t[s.kind], s.code]
  if (s.kind === 'complete') title.push(label(s.code, lang)!)
  if (s.group) title.push(label(s.group, lang)!)
  lines.push('', title.join(' · '))
  if (s.neighbors.length) lines.push(t.neighbors + ' ' + s.neighbors.map(n => n + ' ' + label(n, lang)).join(' / '))
  for (const r of s.results) {
    const outcome = r.state === 'INSUFFICIENT' || r.state === 'BALANCED' ? t[r.state] : r.pole
    const proportions = r.state === 'INSUFFICIENT' ? '' : ' · ' + percent(r.share!) + ' / ' + percent(r.opposite!)
    lines.push('', t[r.axis] + ' · ' + outcome + proportions,
      [t.evidence + ' ' + r.axis[0] + '=' + r.left + ' · ' + r.axis[1] + '=' + r.right + ' (E=' + r.weight + ')',
        t.independent + ' ' + r.independent, t.sides + ' ' + r.axis[0] + '=' + r.leftSupport + ' · ' + r.axis[1] + '=' + r.rightSupport,
        t.dateCount + ' ' + r.dates.length].join(' · '))
    if (r.failed.length) lines.push(r.failed.map(reason => t[reason]).join(' · '))
    if (r.sensitivity) for (const by of ['goal', 'session'] as const) {
      const a = r.sensitivity[by]
      if (!a) {
        lines.push(t[by] + ' · ' + t.unavailable)
        continue
      }
      const { same, balanced, opposite, insufficient } = a.outcomes
      lines.push([t[by], t.same + ' ' + same + '/' + a.total, t.balanced + ' ' + balanced + '/' + a.total,
        t.opposite + ' ' + opposite + '/' + a.total, t.INSUFFICIENT + ' ' + insufficient + '/' + a.total].join(' · '))
    }
    if (r.broad && r.state !== 'INSUFFICIENT') {
      const { detailed, brief, comparison } = r.broad
      const state = comparison.state
      lines.push(t.broad + ' · D=' + detailed + ' · B=' + brief + ' · ' +
        (state === 'LEFT' ? 'D' : state === 'RIGHT' ? 'B' : t[state]))
    }
  }
  if (report.mode === 'demo' && report.missingReview) {
    const gap = report.missingReview
    lines.push('', t.gap + ' · G' + gap.goal)
    for (const s of gap.scenarios) {
      const outcome = s.direction === 'BALANCED' ? t.BALANCED : s.direction === 'LEFT' ? 'S' : 'A'
      lines.push((s.side === 'LEFT' ? '+1 S' : '+1 A') + ' → ' + outcome +
        ' · S = ' + percent(s.share!) + ' (' + s.share + ')')
    }
    if (gap.sensitive) lines.push(t.sensitive)
  }
  if (report.evidence.length) {
    lines.push('', t.trace)
    for (const e of report.evidence) {
      const p = e.direction.pole
      lines.push(['G' + e.goals.join('/G'), '#' + e.choice, e.refs.map(r => 'F' + r.file + '.' + r.row).join(','),
        e.day, t[e.basis], p + ' ' + t[p], t[e.grade]].join(' · '))
    }
    lines.push('', t.formula, t.caution)
  }
  return lines.join('\n')
}
