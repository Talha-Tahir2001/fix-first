import { eq } from 'drizzle-orm'
import db from '@/db'
import { analyses, analysisEvents, issues, reviews, sources } from '@/db/schema'
import { newId } from '@/lib/ids'
import type { AnalysisStats } from '@/lib/types'

/**
 * A run that produced no event for this long is considered dead:
 * the server restarted, or an external call hung. The runner's own
 * budget is 280s, so 15 minutes can only be a stall.
 */
const STALE_MS = 15 * 60 * 1000

const IN_PROGRESS = new Set([
  'queued',
  'planning',
  'discovering',
  'fetching',
  'extracting',
  'analyzing',
])

export interface ReconcileResult {
  changed: boolean
  status: string
  partial: boolean
  errorMessage: string | null
}

async function logEvent(analysisId: string, step: string, status: string, message: string) {
  await db.insert(analysisEvents).values({
    id: newId('evt'),
    analysisId,
    step,
    status,
    message,
  })
}

/**
 * Un-stick an analysis whose background run died mid-flight.
 * If enough reviews were persisted, the analysis is recovered as a
 * partial "ready" so the owner keeps the work that was done; otherwise
 * it is marked failed with a clear message.
 */
export async function reconcileStaleAnalysis(input: {
  id: string
  status: string
  startedAt: Date
}): Promise<ReconcileResult> {
  if (!IN_PROGRESS.has(input.status)) {
    return { changed: false, status: input.status, partial: false, errorMessage: null }
  }
  if (Date.now() - input.startedAt.getTime() < STALE_MS) {
    return { changed: false, status: input.status, partial: false, errorMessage: null }
  }

  const [reviewRows, sourceRows, issueRows] = await Promise.all([
    db
      .select({ rating: reviews.rating, sentiment: reviews.sentiment })
      .from(reviews)
      .where(eq(reviews.analysisId, input.id)),
    db.select({ status: sources.status }).from(sources).where(eq(sources.analysisId, input.id)),
    db.select({ id: issues.id }).from(issues).where(eq(issues.analysisId, input.id)),
  ])

  const finishedAt = new Date()

  if (reviewRows.length >= 5) {
    const counts = { positive: 0, neutral: 0, negative: 0 }
    for (const review of reviewRows) {
      if (review.sentiment === 'positive') counts.positive++
      else if (review.sentiment === 'negative') counts.negative++
      else counts.neutral++
    }
    const rated = reviewRows.filter((r) => r.rating)
    const avgRating = rated.length
      ? Math.round((rated.reduce((sum, r) => sum + (r.rating ?? 0), 0) / rated.length) * 10) / 10
      : null
    const sourceCount = sourceRows.filter((s) => s.status === 'fetched').length
    const stats: AnalysisStats = {
      reviewCount: reviewRows.length,
      sourceCount,
      sourceTotal: sourceRows.length,
      avgRating,
      negativeShare: Math.round((counts.negative / reviewRows.length) * 100),
      sentiment: counts,
      issues: issueRows.length,
      budget: { searches: 0, maps: 0, scrapes: 0 },
      stoppedReason: 'recovered after a stall',
    }
    const summary = `This analysis stalled and was recovered with partial results: ${reviewRows.length} reviews were read and ${issueRows.length} issues were ranked.`

    await db
      .update(analyses)
      .set({
        status: 'ready',
        partial: true,
        summary,
        stats,
        finishedAt,
        errorCode: null,
        errorMessage: null,
      })
      .where(eq(analyses.id, input.id))
    await logEvent(input.id, 'recovered', 'done', 'Recovered a stalled analysis with partial results')

    return { changed: true, status: 'ready', partial: true, errorMessage: null }
  }

  const message =
    'The analysis stopped responding. The server may have restarted - start a new analysis.'
  await db
    .update(analyses)
    .set({ status: 'failed', errorCode: 'stalled', errorMessage: message, finishedAt })
    .where(eq(analyses.id, input.id))
  await logEvent(input.id, 'failed', 'failed', message)

  return { changed: true, status: 'failed', partial: false, errorMessage: message }
}
