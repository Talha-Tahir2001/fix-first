import 'server-only'
import { eq } from 'drizzle-orm'
import db from '@/db'
import { businesses, reviews, issues } from '@/db/schema'
import { askPrompt } from './prompts'

interface Retrieved {
  n: number
  review: typeof reviews.$inferSelect
  score: number
}

const STOPWORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'do', 'does', 'did', 'people', 'mention', 'about',
  'what', 'any', 'anything', 'say', 'says', 'said', 'in', 'on', 'of', 'to', 'for',
  'and', 'or', 'we', 'i', 'you', 'they', 'it', 'this', 'that', 'with', 'have', 'has',
  'should', 'fix', 'first', 'worse', 'than', 'there', 'how', 'why', 'when', 'where',
  'can', 'could', 'would', 'my', 'our', 'their', 'me', 'us', 'be', 'been', 'from',
])

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N} ]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOPWORDS.has(t))
}

export function retrieveReviews(question: string, all: (typeof reviews.$inferSelect)[]): Retrieved[] {
  const qs = tokens(question)
  if (qs.length === 0) return []

  const scored = all.map((review) => {
    const text = review.text.toLowerCase()
    let score = 0
    for (const token of qs) {
      if (text.includes(token)) score += 1
      else if (token.length > 4 && text.includes(token.slice(0, 4))) score += 0.4
    }
    return { review, score }
  })

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map((s, i) => ({ n: i + 1, review: s.review, score: s.score }))
}

export async function buildAskContext(analysisId: string, question: string) {
  const all = await db.select().from(reviews).where(eq(reviews.analysisId, analysisId))
  const top = retrieveReviews(question, all)
  const issueRows = await db.select().from(issues).where(eq(issues.analysisId, analysisId))

  const context = top
    .map(
      (r) =>
        `[${r.n}] (${r.review.rating ?? '?'}★, ${r.review.sentiment ?? 'unlabeled'}) ${r.review.text}`,
    )
    .join('\n')

  const issueSummary = issueRows
    .slice(0, 6)
    .map((i) => `- ${i.label} (${i.category}, impact ${i.impact}, ${i.evidenceCount} mentions)`)
    .join('\n')

  const citations = top.map((r) => ({
    n: r.n,
    sourceUrl: r.review.sourceUrl,
    author: r.review.author,
    rating: r.review.rating,
    snippet: r.review.text.slice(0, 120),
  }))

  return { context, issueSummary, citations, topScore: top[0]?.score ?? 0 }
}

export const REFUSAL =
  "I don't have enough reviews about that in this analysis. Try asking about service, wait time, food, delivery, or parking."

export function buildPrompt(input: {
  businessName: string
  question: string
  context: string
  issueSummary: string
}) {
  const context = input.issueSummary
    ? `${input.context}\n\nKnown issues:\n${input.issueSummary}`
    : input.context
  return askPrompt({
    businessName: input.businessName,
    question: input.question,
    context,
    sourceCount: 0,
  })
}

export async function getBusinessName(businessId: string) {
  const row = await db.select().from(businesses).where(eq(businesses.id, businessId)).limit(1)
  return row[0]?.name ?? 'this business'
}
