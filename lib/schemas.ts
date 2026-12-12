import { z } from 'zod'

/* ------------------------------------------------------------------ */
/* URL safety                                                          */
/* ------------------------------------------------------------------ */

const PRIVATE_HOST =
  /^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\]|\[?fd[0-9a-f]{2}:)/i

export function parseSafeHttpUrl(value: string): string | null {
  try {
    const url = new URL(value.trim())
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (PRIVATE_HOST.test(url.hostname)) return null
    return url.toString()
  } catch {
    return null
  }
}

export const safeUrlSchema = z
  .string()
  .trim()
  .min(1)
  .refine((v) => parseSafeHttpUrl(v) !== null, 'Use a valid http(s) URL')

/* ------------------------------------------------------------------ */
/* API input                                                           */
/* ------------------------------------------------------------------ */

export const categorySchema = z.enum(['restaurant', 'clinic', 'salon', 'retail', 'other'])

export const createAnalysisSchema = z.object({
  businessName: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80).default('Lahore'),
  category: categorySchema.optional(),
  website: safeUrlSchema.optional().or(z.literal('').transform(() => undefined)),
  sourceUrls: z.array(safeUrlSchema).max(5).optional(),
})

export const askSchema = z.object({
  question: z.string().trim().min(2).max(500),
})

export const replyRequestSchema = z.object({
  tone: z.enum(['professional', 'warm', 'brief']).default('professional'),
})

/* ------------------------------------------------------------------ */
/* LLM output                                                          */
/* ------------------------------------------------------------------ */

export const sourceTypeSchema = z.enum([
  'google_maps',
  'foodpanda',
  'tripadvisor',
  'facebook',
  'instagram',
  'website',
  'other',
])

/** Models often return "★★★★☆", "4/5" or "4" for a rating. Normalize it. */
const ratingSchema = z.preprocess((value) => {
  if (value === null || value === undefined || value === '') return undefined
  if (typeof value === 'number') return value
  if (typeof value === 'string') {
    const filled = (value.match(/★/g) ?? []).length
    if (filled) return filled
    const match = value.match(/(\d+(?:\.\d+)?)/)
    if (match) return Number(match[1])
  }
  return undefined
}, z.number().min(1).max(5).optional())

/** Accept the common alias keys models produce instead of the schema keys. */
function normalizeExtractedReview(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw
  const r = raw as Record<string, unknown>
  return {
    ...r,
    text: r.text ?? r.comment ?? r.review ?? r.content ?? r.body,
    author: r.author ?? r.name ?? r.reviewer ?? r.user,
    rating: r.rating ?? r.stars ?? r.score,
    date: r.date ?? r.reviewDate ?? r.createdAt,
    sourceType: r.sourceType ?? r.source,
  }
}

const extractedReviewSchema = z.preprocess(
  normalizeExtractedReview,
  z.object({
    author: z.string().max(120).optional(),
    rating: ratingSchema,
    date: z.string().max(40).optional(),
    text: z.string().min(5).max(2000),
    language: z.string().max(20).optional(),
    sourceUrl: z.string(),
    sourceType: sourceTypeSchema.optional().default('other'),
  }),
)

export const extractionResultSchema = z.object({
  reviews: z.array(extractedReviewSchema).max(80),
  context: z.string().max(2000).optional(),
})

export const sentimentResultSchema = z.object({
  items: z.array(
    z.object({
      index: z.number(),
      sentiment: z.enum(['positive', 'neutral', 'negative']),
      score: z.number().min(0).max(1),
      reason: z.string().max(200),
    }),
  ),
})

export const issueCategorySchema = z.enum([
  'service',
  'food quality',
  'hygiene',
  'wait time',
  'staff',
  'pricing',
  'ambience',
  'delivery',
  'accuracy',
  'other',
])

export const clusterResultSchema = z.object({
  issues: z
    .array(
      z.object({
        label: z.string().min(3).max(80),
        category: issueCategorySchema,
        summary: z.string().min(10).max(400),
        severity: z.number().min(1).max(5),
        reviewIndexes: z.array(z.number()).min(1),
      }),
    )
    .max(8),
  strengths: z
    .array(
      z.object({
        label: z.string().min(3).max(80),
        summary: z.string().min(5).max(300),
        reviewIndexes: z.array(z.number()),
      }),
    )
    .max(5),
})

export const recommendationResultSchema = z.object({
  recommendations: z.array(
    z.object({
      issueIndex: z.number(),
      action: z.string().min(5).max(300),
      rationale: z.string().min(5).max(400),
      effort: z.enum(['low', 'medium', 'high']),
      expectedImpact: z.enum(['low', 'medium', 'high']),
    }),
  ),
})

export const replyResultSchema = z.object({
  professional: z.string().min(20).max(1200),
  warm: z.string().min(20).max(1200),
  brief: z.string().min(20).max(1200),
})

export type ExtractionResult = z.infer<typeof extractionResultSchema>
export type ClusterResult = z.infer<typeof clusterResultSchema>
export type RecommendationResult = z.infer<typeof recommendationResultSchema>
export type ReplyResult = z.infer<typeof replyResultSchema>
export type SentimentResult = z.infer<typeof sentimentResultSchema>
export type CreateAnalysisInput = z.infer<typeof createAnalysisSchema>
