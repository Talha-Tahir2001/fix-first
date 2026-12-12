import { eq } from 'drizzle-orm'
import db from '@/db'
import { analyses, businesses, issueEvidence, issues, replyDrafts } from '@/db/schema'
import { newId } from '@/lib/ids'
import { replyRequestSchema } from '@/lib/schemas'
import { draftReplies } from '@/lib/agent/analyze'

export const maxDuration = 120

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  let body: unknown = {}
  try {
    body = await request.json()
  } catch {
    /* default */
  }
  const parsed = replyRequestSchema.safeParse(body)
  if (!parsed.success) return Response.json({ error: 'Invalid tone.' }, { status: 400 })

  const issue = (await db.select().from(issues).where(eq(issues.id, id)).limit(1))[0]
  if (!issue) return Response.json({ error: 'Issue not found.' }, { status: 404 })

  const evidence = await db
    .select()
    .from(issueEvidence)
    .where(eq(issueEvidence.issueId, id))
    .limit(3)

  const existing = await db.select().from(replyDrafts).where(eq(replyDrafts.issueId, id))
  let drafts = existing
  if (drafts.length === 0) {
    const analysis = (
      await db.select().from(analyses).where(eq(analyses.id, issue.analysisId)).limit(1)
    )[0]
    const business = analysis
      ? (await db.select().from(businesses).where(eq(businesses.id, analysis.businessId)).limit(1))[0]
      : undefined

    const generated = await draftReplies({
      businessName: business?.name ?? 'the business',
      issueLabel: issue.label,
      quotes: evidence.map((e) => e.quote),
    })
    for (const draft of generated) {
      await db.insert(replyDrafts).values({
        id: newId('rep'),
        analysisId: issue.analysisId,
        issueId: id,
        tone: draft.tone,
        content: draft.content,
      })
    }
    drafts = await db.select().from(replyDrafts).where(eq(replyDrafts.issueId, id))
  }

  const selected = drafts.find((d) => d.tone === parsed.data.tone) ?? drafts[0]
  return Response.json({ content: selected?.content ?? '', drafts })
}
