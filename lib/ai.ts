import 'server-only'
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import type { LanguageModel } from 'ai'
import { z } from 'zod'

type ProviderId = 'aiml' | 'openrouter'

const PROVIDERS: Record<
  ProviderId,
  { name: string; baseURL: string; keyEnv: string; defaultModel: string }
> = {
  aiml: {
    name: 'aiml',
    baseURL: 'https://api.aimlapi.com/v1',
    keyEnv: 'AIML_API_KEY',
    defaultModel: 'tencent/hy4',
  },
  openrouter: {
    name: 'openrouter',
    baseURL: 'https://openrouter.ai/api/v1',
    keyEnv: 'OPENROUTER_API_KEY',
    defaultModel: 'tencent/hy4',
  },
}

export function llmConfig() {
  const id = (process.env.LLM_PROVIDER ?? 'aiml') as ProviderId
  const provider = PROVIDERS[id] ?? PROVIDERS.aiml
  const apiKey = process.env.LLM_API_KEY ?? process.env[provider.keyEnv]
  const model = process.env.LLM_MODEL ?? provider.defaultModel
  return { id, ...provider, apiKey, model }
}

export function getModel(): LanguageModel {
  const config = llmConfig()
  if (!config.apiKey) {
    throw new Error(
      `No LLM API key. Set ${config.keyEnv} (or LLM_API_KEY) in .env.local.`,
    )
  }
  const provider = createOpenAICompatible({
    name: config.name,
    baseURL: process.env.LLM_BASE_URL ?? config.baseURL,
    apiKey: config.apiKey,
  })
  return provider(config.model)
}

/**
 * OpenAI-compatible providers only enforce "valid JSON", not our schema.
 * Appending the JSON schema to the prompt keeps models on the exact shape.
 */
export function schemaHint(schema: z.ZodType): string {
  try {
    const json = z.toJSONSchema(schema)
    return `\n\nOutput format: reply with ONE JSON value that conforms to the schema below. The schema describes the shape of your answer. Do not return the schema itself.
${JSON.stringify(json)}`
  } catch {
    return '\n\nOutput format: reply with valid JSON only.'
  }
}
