import 'server-only'
import { clusterResultSchema, recommendationResultSchema, replyResultSchema } from '@/lib/schemas'
import { clusterPrompt, recommendPrompt, replyPrompt } from './prompts'
import { generateStructured } from './llm'

export interface ReviewForAnalysis {
  index: number
  text: string
  rating?: number | null
  source: string
  date?: string | null
}

export async function clusterIssues(input: {
  businessName: string
  reviews: ReviewForAnalysis[]
}) {
  return generateStructured({
    schema: clusterResultSchema,
    temperature: 0.2,
    prompt: clusterPrompt(input),
  })
}

export async function recommendFixes(input: {
  businessName: string
  issues: {
    index: number
    label: string
    category: string
    summary: string
    severity: number
    evidence: number
  }[]
}) {
  const object = await generateStructured({
    schema: recommendationResultSchema,
    temperature: 0.3,
    prompt: recommendPrompt(input),
  })
  return object.recommendations
}

export async function draftReplies(input: {
  businessName: string
  issueLabel: string
  quotes: string[]
}) {
  const object = await generateStructured({
    schema: replyResultSchema,
    temperature: 0.5,
    prompt: replyPrompt(input),
  })
  return (['professional', 'warm', 'brief'] as const).map((tone) => ({
    tone,
    content: object[tone],
  }))
}
