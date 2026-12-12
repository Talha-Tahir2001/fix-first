import 'server-only'
import { eq } from 'drizzle-orm'
import db from '@/db'
import { sourcePages } from '@/db/schema'
import { hashText } from '@/lib/ids'
import { olostepScrape } from './client'

const CACHE_TTL_MS = 24 * 60 * 60 * 1000
export const MAX_PAGE_CHARS = 40_000

/**
 * Scrape a URL through Olostep, reusing a page fetched in the last 24h.
 * Keeps credit usage low and makes repeated demo runs free.
 */
export async function scrapeWithCache(url: string): Promise<{ markdown: string; title?: string }> {
  const urlHash = await hashText(url)
  const existing = await db.select().from(sourcePages).where(eq(sourcePages.urlHash, urlHash)).limit(1)

  if (existing[0] && Date.now() - existing[0].fetchedAt.getTime() < CACHE_TTL_MS) {
    return { markdown: existing[0].markdown }
  }

  const page = await olostepScrape({ url })
  const markdown = page.markdown.slice(0, MAX_PAGE_CHARS)

  await db
    .insert(sourcePages)
    .values({ urlHash, url, markdown, fetchedAt: new Date() })
    .onConflictDoUpdate({
      target: sourcePages.urlHash,
      set: { markdown, fetchedAt: new Date() },
    })

  return { markdown, title: page.title }
}
