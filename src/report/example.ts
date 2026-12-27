import { demo, type Demo } from '../analysis/demo.js'
import { score, version } from '../scoring/index.js'
import { gapEffect } from '../scoring/axis.js'

export function demoReport(example: Demo) {
  const result = demo(example)
  return { mode: 'demo' as const, synthetic: true, example, version, status: 'complete' as const,
    missingReview: result.opportunity
      ? gapEffect(result.opportunity.axis, result.evidence, result.opportunity.goal) : null,
    ...result, score: score(result.evidence) }
}
