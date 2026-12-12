import 'server-only'

const BASE_URL = process.env.OLOSTEP_BASE_URL ?? 'https://api.olostep.com/v1'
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

interface OlostepEnvelope {
  error?: { type?: string; code?: string; message?: string }
}

async function request<T>(path: string, body: unknown, attempt = 0): Promise<T> {
  const apiKey = process.env.OLOSTEP_API_KEY
  if (!apiKey) {
    throw new OlostepError(
      'OLOSTEP_API_KEY is not configured. Add it to .env to run live analyses.',
      'missing_api_key',
      500,
    )
  }

  const started = Date.now()
  let res: Response
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (err) {
    if (attempt === 0) return request<T>(path, body, 1)
    throw new OlostepError(
      err instanceof Error && err.name === 'TimeoutError'
        ? 'Olostep request timed out.'
        : 'Could not reach Olostep.',
      'network_error',
      502,
    )
  }

  const ms = Date.now() - started
  console.info(JSON.stringify({ source: 'olostep', path, status: res.status, ms }))

  if ((res.status === 429 || res.status >= 500) && attempt === 0) {
    await new Promise((r) => setTimeout(r, 800))
    return request<T>(path, body, 1)
  }

  if (!res.ok) {
    let message = `Olostep request failed (${res.status}).`
    let code = 'olostep_error'
    try {
      const data = (await res.json()) as OlostepEnvelope
      message = data.error?.message ?? message
      code = data.error?.code ?? code
    } catch {
      /* keep default */
    }
    throw new OlostepError(message, code, res.status)
  }

  return (await res.json()) as T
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
  const data = await request<{ result?: { links?: SearchLink[] } }>('/searches', {
    query: input.query,
    limit: input.limit ?? 10,
  })
  return data.result?.links ?? []
}

export async function olostepMap(input: { url: string; topN?: number }): Promise<string[]> {
  const data = await request<{ urls?: string[] }>('/maps', {
    url: input.url,
    top_n: input.topN ?? 200,
  })
  return data.urls ?? []
}

export async function olostepScrape(input: { url: string }): Promise<{
  markdown: string
  title?: string
  finalUrl: string
}> {
  const data = await request<{
    url_to_scrape?: string
    result?: {
      markdown_content?: string | null
      page_metadata?: { title?: string; status_code?: number }
    }
  }>('/scrapes', {
    url_to_scrape: input.url,
    formats: ['markdown'],
  })

  const markdown = data.result?.markdown_content ?? ''
  if (!markdown.trim()) {
    throw new OlostepError('The page returned no readable content.', 'empty_content', 502)
  }
  return {
    markdown,
    title: data.result?.page_metadata?.title,
    finalUrl: data.url_to_scrape ?? input.url,
  }
}

export async function olostepCreateMonitor(input: {
  query: string
  frequency?: string
}): Promise<{ id: string; status: string }> {
  const data = await request<{ id: string; status: string }>('/monitors', {
    query: input.query,
    frequency: input.frequency ?? 'every day at 9am',
  })
  return { id: data.id, status: data.status ?? 'provisioning' }
}
