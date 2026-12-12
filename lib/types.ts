export interface AnalysisStats {
  reviewCount: number
  sourceCount: number
  sourceTotal?: number
  avgRating: number | null
  negativeShare: number
  sentiment: { positive: number; neutral: number; negative: number }
  issues: number
  strengths?: { label: string; summary: string; reviewIndexes: number[] }[]
  budget?: { searches: number; maps: number; scrapes: number }
  stoppedReason?: string
  elapsedMs?: number
}
