import 'server-only'
import { asc, desc, eq } from 'drizzle-orm'
import db from '@/db'
import {
  analyses,
  businesses,
  chatMessages,
  issueEvidence,
  issues,
  monitors,
  recommendations,
  replyDrafts,
  reviews,
  sources,
} from '@/db/schema'
import { reconcileStaleAnalysis } from '@/lib/agent/reconcile'

export async function getAnalysisHeader(id: string) {
  const analysis = (await db.select().from(analyses).where(eq(analyses.id, id)).limit(1))[0]
  if (!analysis) return null

  const reconciled = await reconcileStaleAnalysis(analysis)
  const finalAnalysis = reconciled.changed
    ? {
        ...analysis,
        status: reconciled.status,
        partial: reconciled.partial,
        errorMessage: reconciled.errorMessage,
      }
    : analysis

  const business = (
    await db.select().from(businesses).where(eq(businesses.id, analysis.businessId)).limit(1)
  )[0]
  return { analysis: finalAnalysis, business: business ?? null }
}

export async function getIssues(analysisId: string) {
  return db
    .select()
    .from(issues)
    .where(eq(issues.analysisId, analysisId))
    .orderBy(asc(issues.rank))
}

export async function getSources(analysisId: string) {
  return db.select().from(sources).where(eq(sources.analysisId, analysisId))
}

export async function getReviews(analysisId: string) {
  return db.select().from(reviews).where(eq(reviews.analysisId, analysisId))
}

export async function getRecommendations(analysisId: string) {
  const rows = await db
    .select({ rec: recommendations, issueId: issues.id })
    .from(recommendations)
    .innerJoin(issues, eq(recommendations.issueId, issues.id))
    .where(eq(issues.analysisId, analysisId))
  return rows.map((r) => r.rec)
}

export async function getIssueDetail(analysisId: string, issueId: string) {
  const issue = (await db.select().from(issues).where(eq(issues.id, issueId)).limit(1))[0]
  if (!issue || issue.analysisId !== analysisId) return null

  const evidence = await db
    .select({ quote: issueEvidence.quote, review: reviews })
    .from(issueEvidence)
    .innerJoin(reviews, eq(issueEvidence.reviewId, reviews.id))
    .where(eq(issueEvidence.issueId, issueId))

  const rec = (
    await db.select().from(recommendations).where(eq(recommendations.issueId, issueId)).limit(1)
  )[0]

  const replies = await db.select().from(replyDrafts).where(eq(replyDrafts.issueId, issueId))

  return { issue, evidence, recommendation: rec ?? null, replies }
}

export async function getReviewIssueTags(analysisId: string) {
  const rows = await db
    .select({ reviewId: issueEvidence.reviewId, label: issues.label, issueId: issues.id })
    .from(issueEvidence)
    .innerJoin(issues, eq(issueEvidence.issueId, issues.id))
    .where(eq(issues.analysisId, analysisId))

  const map = new Map<string, { label: string; issueId: string }[]>()
  for (const row of rows) {
    const list = map.get(row.reviewId) ?? []
    list.push({ label: row.label, issueId: row.issueId })
    map.set(row.reviewId, list)
  }
  return map
}

export async function getChat(analysisId: string) {
  return db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.analysisId, analysisId))
    .orderBy(asc(chatMessages.createdAt))
}

export async function getReplies(analysisId: string) {
  return db.select().from(replyDrafts).where(eq(replyDrafts.analysisId, analysisId))
}

export async function getMonitors(analysisId: string) {
  return db.select().from(monitors).where(eq(monitors.analysisId, analysisId))
}

export async function getRecentAnalyses(limit = 50) {
  return db
    .select({ analysis: analyses, business: businesses })
    .from(analyses)
    .innerJoin(businesses, eq(analyses.businessId, businesses.id))
    .orderBy(desc(analyses.startedAt))
    .limit(limit)
}
