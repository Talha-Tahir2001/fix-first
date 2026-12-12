export interface ImpactInput {
  severity: number // 1-5
  evidenceCount: number
  negativeReviewCount: number
  avgAgeDays: number | null
}

export interface ImpactBreakdown {
  severity: number
  frequency: number
  recency: number
  confidence: number
  impact: number
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

/**
 * Impact score, 0-100, per SPEC.md §7.4.
 * 0.35 severity + 0.30 frequency + 0.20 recency + 0.15 confidence
 */
export function computeImpact(input: ImpactInput): ImpactBreakdown {
  const severityN = clamp01((input.severity - 1) / 4)
  const frequencyN = clamp01(input.evidenceCount / Math.max(1, input.negativeReviewCount))
  const recencyN =
    input.avgAgeDays === null ? 0.5 : clamp01(1 - Math.min(1, input.avgAgeDays / 730))
  const confidenceN = clamp01(input.evidenceCount / 5)

  const impact = Math.round(
    100 * (0.35 * severityN + 0.3 * frequencyN + 0.2 * recencyN + 0.15 * confidenceN),
  )

  return {
    severity: Math.round(severityN * 100),
    frequency: Math.round(frequencyN * 100),
    recency: Math.round(recencyN * 100),
    confidence: Math.round(confidenceN * 100),
    impact,
  }
}

export function impactBand(impact: number): 'critical' | 'warning' | 'neutral' {
  if (impact >= 70) return 'critical'
  if (impact >= 40) return 'warning'
  return 'neutral'
}
