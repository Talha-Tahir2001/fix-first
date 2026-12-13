import 'server-only'
import { generateObject } from 'ai'
import { z } from 'zod'
import { getModel, schemaHint } from '@/lib/ai'

const LLM_TIMEOUT_MS = Number(process.env.LLM_TIMEOUT_MS ?? 90_000)

/**
 * Structured generation for OpenAI-compatible providers.
 * - Appends the JSON schema to the prompt (providers only enforce valid JSON).
 * - Retries once with a repair prompt when the output fails Zod validation.
 * - Aborts a hung request instead of blocking the pipeline forever.
 */
export async function generateStructured<T extends z.ZodType>(input: {
  schema: T
  prompt: string
  temperature?: number
}): Promise<z.infer<T>> {
  const basePrompt = input.prompt + schemaHint(input.schema)

  try {
    const { object } = await generateObject({
      model: getModel(),
      schema: input.schema,
      temperature: input.temperature ?? 0.2,
      prompt: basePrompt,
      abortSignal: AbortSignal.timeout(LLM_TIMEOUT_MS),
    })
    return object as z.infer<T>
  } catch (err) {
    const text = (err as { text?: string }).text ?? ''
    const reason = err instanceof Error ? err.message : 'Output was invalid.'

    const { object } = await generateObject({
      model: getModel(),
      schema: input.schema,
      temperature: 0,
      prompt: `${basePrompt}

Your previous answer was invalid: ${reason.slice(0, 300)}
Previous answer:
${text.slice(0, 6000)}

Return a corrected JSON value that conforms to the schema. Do not return the schema itself.`,
      abortSignal: AbortSignal.timeout(LLM_TIMEOUT_MS),
    })
    return object as z.infer<T>
  }
}
