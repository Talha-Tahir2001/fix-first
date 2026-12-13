import { eq } from 'drizzle-orm'
import db from '@/db'
import {
  analyses,
  businesses,
  chatMessages,
  issueEvidence,
  issues,
  recommendations,
  replyDrafts,
  reviews,
  sources,
} from '@/db/schema'
import { reconcileStaleAnalysis } from '@/lib/agent/reconcile'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const analysisRow = (await db.select().from(analyses).where(eq(analyses.id, id)).limit(1))[0]
  if (!analysisRow) {
    return Response.json({ error: 'Analysis not found.' }, { status: 404 })
  }

  const reconciled = await reconcileStaleAnalysis(analysisRow)
  const analysis = reconciled.changed
    ? {
        ...analysisRow,
        status: reconciled.status,
        partial: reconciled.partial,
        errorMessage: reconciled.errorMessage,
      }
    : analysisRow

  const [business, sourceRows, reviewRows, issueRows, recRows, replyRows, chatRows, evidenceRows] =
    await Promise.all([
      db.select().from(businesses).where(eq(businesses.id, analysis.businessId)).limit(1),
      db.select().from(sources).where(eq(sources.analysisId, id)),
      db.select().from(reviews).where(eq(reviews.analysisId, id)),
      db.select().from(issues).where(eq(issues.analysisId, id)),
      db
        .select({ rec: recommendations, issueId: issues.id })
        .from(recommendations)
        .innerJoin(issues, eq(recommendations.issueId, issues.id))
        .where(eq(issues.analysisId, id)),
      db.select().from(replyDrafts).where(eq(replyDrafts.analysisId, id)),
      db.select().from(chatMessages).where(eq(chatMessages.analysisId, id)),
      db
        .select({ evidence: issueEvidence, issueId: issues.id })
        .from(issueEvidence)
        .innerJoin(issues, eq(issueEvidence.issueId, issues.id))
        .where(eq(issues.analysisId, id)),
    ])

  return Response.json({
    analysis,
    business: business[0] ?? null,
    sources: sourceRows,
    reviews: reviewRows,
    issues: issueRows.sort((a, b) => a.rank - b.rank),
    recommendations: recRows.map((r) => r.rec),
    replies: replyRows,
    evidence: evidenceRows.map((e) => ({ ...e.evidence, issueId: e.issueId })),
    chat: chatRows,
  })
}
