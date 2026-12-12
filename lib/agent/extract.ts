import 'server-only'
import { generateStructured } from './llm'
import { extractionResultSchema, sentimentResultSchema } from '@/lib/schemas'
import { extractPrompt, sentimentPrompt } from './prompts'
import type { z } from 'zod'

export type ExtractedReview = z.infer<typeof extractionResultSchema>['reviews'][number]

export async function extractReviewsFromPage(input: {
  businessName: string
  city: string
  sourceUrl: string
  markdown: string
}): Promise<{ reviews: ExtractedReview[]; context?: string }> {
  const object = await generateStructured({
    schema: extractionResultSchema,
    temperature: 0.1,
    prompt: extractPrompt(input),
  })

  const reviews = object.reviews
    .filter((r) => r.text.trim().length >= 5)
    .map((r) => ({ ...r, sourceUrl: input.sourceUrl }))

  return { reviews, context: object.context }
}

export interface SentimentItem {
  index: number
  sentiment: 'positive' | 'neutral' | 'negative'
  score: number
  reason: string
}

export async function classifySentiment(
  reviews: { text: string; rating?: number | null }[],
): Promise<SentimentItem[]> {
  if (reviews.length === 0) return []

  const indexed = reviews.map((r, index) => ({ index, text: r.text, rating: r.rating }))
  try {
    const object = await generateStructured({
      schema: sentimentResultSchema,
      temperature: 0.1,
      prompt: sentimentPrompt(indexed),
    })
    const byIndex = new Map(object.items.map((i) => [i.index, i]))
    return indexed.map((r) => byIndex.get(r.index) ?? heuristicSentiment(r.index, r.rating))
  } catch (err) {
    console.warn('sentiment LLM failed, using rating heuristic', err)
    return indexed.map((r) => heuristicSentiment(r.index, r.rating))
  }
}

function heuristicSentiment(index: number, rating?: number | null): SentimentItem {
  if (!rating) return { index, sentiment: 'neutral', score: 0.4, reason: 'No rating or model label' }
  if (rating <= 2)
    return { index, sentiment: 'negative', score: 0.7, reason: `Rated ${rating}/5` }
  if (rating === 3) return { index, sentiment: 'neutral', score: 0.6, reason: 'Rated 3/5' }
  return { index, sentiment: 'positive', score: 0.7, reason: `Rated ${rating}/5` }
}
