import 'server-only'
import Olostep, { Format } from 'olostep'

const TIMEOUT_MS = 60_000

export class OlostepError extends Error {
  code: string
  status: number
  constructor(message: string, code = 'olostep_error', status = 500) {
    super(message)
    this.name = 'OlostepError'
    this.code = code
    this.status = status
  }
}

let client: Olostep | null = null

function getClient(): Olostep {
  const apiKey = process.env.OLOSTEP_API_KEY
  if (!apiKey) {
    throw new OlostepError(
      'OLOSTEP_API_KEY is not configured. Add it to .env to run live analyses.',
      'missing_api_key',
      500,
    )
  }
  client ??= new Olostep({
    apiKey,
    timeoutMs: TIMEOUT_MS,
    retry: { maxRetries: 1, initialDelayMs: 800 },
    logger: {
      debug: () => {},
      info: () => {},
      warn: (...args: unknown[]) => console.warn(...args),
      error: (...args: unknown[]) => console.error(...args),
    },
  })
  return client
}

/** Run one Olostep call with structured logging and a uniform error type. */
async function run<T>(operation: string, fn: (c: Olostep) => Promise<T>): Promise<T> {
  const started = Date.now()
  try {
    const result = await fn(getClient())
    console.info(
      JSON.stringify({ source: 'olostep', operation, ok: true, ms: Date.now() - started }),
    )
    return result
  } catch (err) {
    if (err instanceof OlostepError) throw err
    const message = err instanceof Error ? err.message : 'Olostep request failed.'
    const status =
      (err as { status?: number; statusCode?: number }).status ??
      (err as { statusCode?: number }).statusCode ??
      502
    console.info(
      JSON.stringify({
        source: 'olostep',
        operation,
        ok: false,
        ms: Date.now() - started,
        error: message,
      }),
    )
    throw new OlostepError(message, 'olostep_error', status)
  }
}

export interface SearchLink {
  url: string
  title?: string
  description?: string
}

export async function olostepSearch(input: {
  query: string
  limit?: number
}): Promise<SearchLink[]> {
  const result = await run('search', (c) =>
    c.searches.create({ query: input.query, limit: input.limit ?? 10 }),
  )
  return (result.links ?? []).map((link) => ({
    url: link.url,
    title: link.title,
    description: link.description,
  }))
}

export async function olostepMap(input: { url: string; topN?: number }): Promise<string[]> {
  const map = await run('map', (c) => c.maps.create({ url: input.url, topN: input.topN ?? 200 }))
  const urls: string[] = []
  for await (const url of map.urls()) urls.push(url)
  return urls
}

export async function olostepScrape(input: { url: string }): Promise<{
  markdown: string
  title?: string
  finalUrl: string
}> {
  const result = await run('scrape', (c) =>
    c.scrapes.create({ url: input.url, formats: [Format.MARKDOWN] }),
  )
  const markdown = result.markdown_content ?? ''
  if (!markdown.trim()) {
    throw new OlostepError('The page returned no readable content.', 'empty_content', 502)
  }
  const metadata = result.page_metadata as { title?: string } | null | undefined
  return {
    markdown,
    title: metadata?.title,
    finalUrl: result.url_to_scrape ?? input.url,
  }
}

export async function olostepCreateMonitor(input: {
  query: string
  frequency?: string
}): Promise<{ id: string; status: string }> {
  const monitor = await run('monitor', (c) =>
    c.monitors.create({
      query: input.query,
      frequency: input.frequency ?? 'every day at 9am',
    }),
  )
  return { id: monitor.id, status: monitor.status ?? 'provisioning' }
}
