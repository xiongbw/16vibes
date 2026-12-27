import { demo, type Sample } from '../analysis/demo.js'
import { score, version } from '../scoring/index.js'
import { gapEffect } from '../scoring/axis.js'

export function demoReport(example: Sample) {
  return scoreSample(demo(example))
}

export function scoreSample(result: ReturnType<typeof demo>) {
  return { mode: 'demo' as const, synthetic: true, version, status: 'complete' as const,
    missingReview: result.opportunity
      ? gapEffect(result.opportunity.axis, result.evidence, result.opportunity.goal) : null,
    ...result, score: score(result.evidence) }
}
