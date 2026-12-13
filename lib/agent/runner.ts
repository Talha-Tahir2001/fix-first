import 'server-only'
import { eq } from 'drizzle-orm'
import db from '@/db'
import {
  analyses,
  businesses,
  issueEvidence,
  issues,
  recommendations,
  replyDrafts,
  reviews,
  sources,
} from '@/db/schema'
import { hashText, newId, normalizeReviewText } from '@/lib/ids'
import { computeImpact } from '@/lib/impact'
import { olostepMap, olostepSearch, OlostepError } from '@/lib/olostep/client'
import { scrapeWithCache } from '@/lib/olostep/cache'
import { clusterIssues, draftReplies, recommendFixes, type ReviewForAnalysis } from './analyze'
import { emitEvent, setAnalysisStatus } from './events'
import { classifySentiment, extractReviewsFromPage, type ExtractedReview } from './extract'

export const BUDGET = {
  searches: 2,
  maps: 1,
  scrapes: 8,
  minReviews: 5,
  targetReviews: 25,
  analysisTimeoutMs: 280_000,
} as const

interface AnalysisInput {
  businessName: string
  city: string
  category?: string
  website?: string
  sourceUrls?: string[]
}

const REVIEW_DOMAINS: [RegExp, string][] = [
  [/google\.[a-z.]+\/maps|google\.[a-z.]+\/search|g\.page/i, 'google_maps'],
  [/foodpanda/i, 'foodpanda'],
  [/tripadvisor/i, 'tripadvisor'],
  [/facebook/i, 'facebook'],
  [/instagram/i, 'instagram'],
  [/yelp/i, 'other'],
  [/zomato/i, 'other'],
  [/trustpilot/i, 'other'],
]

export function sourceTypeFromUrl(url: string): string {
  for (const [pattern, type] of REVIEW_DOMAINS) {
    if (pattern.test(url)) return type
  }
  return 'website'
}

function rankLinks(links: { url: string; title?: string; description?: string }[]): {
  url: string
  title?: string
  description?: string
}[] {
  const seen = new Set<string>()
  const scored = links
    .filter((l) => {
      if (seen.has(l.url)) return false
      seen.add(l.url)
      return true
    })
    .map((l) => {
      let score = 0
      if (REVIEW_DOMAINS.some(([p]) => p.test(l.url))) score += 5
      const title = `${l.title ?? ''} ${l.description ?? ''}`.toLowerCase()
      if (/review|rating|feedback|testimonial/.test(title)) score += 3
      if (/complaint|bad experience|worst/.test(title)) score += 2
      if (/\.(pdf|jpg|png|zip)$/i.test(l.url)) score -= 10
      return { ...l, score }
    })
    .sort((a, b) => b.score - a.score)
  return scored.map(({ url, title, description }) => ({ url, title, description }))
}

export function planQueries(input: AnalysisInput): string[] {
  const quoted = `"${input.businessName}"`
  const place = input.city
  const category = input.category ?? ''
  const queries = [
    `${quoted} ${place} reviews`,
    `${quoted} ${place} ${category} reviews complaints`.replace(/\s+/g, ' ').trim(),
  ]
  if (input.category === 'restaurant') queries.push(`${quoted} foodpanda reviews`)
  return queries.slice(0, BUDGET.searches)
}

function parseReviewDate(value?: string | null): Date | null {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  if (date.getTime() > Date.now() + 86_400_000) return null
  return date
}

function metadataScore(r: ExtractedReview): number {
  return (r.author ? 1 : 0) + (r.rating ? 1 : 0) + (r.date ? 1 : 0) + (r.language ? 1 : 0)
}

export async function runAnalysis(analysisId: string): Promise<void> {
  const startedAt = Date.now()
  const deadline = startedAt + BUDGET.analysisTimeoutMs

  let scrapesUsed = 0
  let searchesUsed = 0
  let mapsUsed = 0
  let stoppedReason = 'completed'

  try {
    const analysisRow = (
      await db.select().from(analyses).where(eq(analyses.id, analysisId)).limit(1)
    )[0]
    if (!analysisRow) return
    const business = (
      await db.select().from(businesses).where(eq(businesses.id, analysisRow.businessId)).limit(1)
    )[0]
    if (!business) throw new Error('Business not found for analysis')

    const input: AnalysisInput = {
      businessName: business.name,
      city: business.city,
      category: business.category ?? undefined,
      website: business.website ?? undefined,
      ...((analysisRow.input as Partial<AnalysisInput> | null) ?? {}),
    }

    if (!process.env.OLOSTEP_API_KEY) {
      throw new OlostepError(
        'OLOSTEP_API_KEY is not configured. Add it to .env to run live analyses, or try the demo.',
        'missing_api_key',
        500,
      )
    }

    /* ------------------------------ plan ------------------------------ */
    await setAnalysisStatus(analysisId, 'planning')
    const queries = planQueries(input)
    await emitEvent(analysisId, 'plan', 'done', 'Planning search queries', { queries })

    /* --------------------------- discover ----------------------------- */
    await setAnalysisStatus(analysisId, 'discovering')
    const seen = new Set<string>()
    const candidates: { url: string; title?: string; description?: string }[] = []

    for (const url of input.sourceUrls ?? []) {
      if (!seen.has(url)) {
        seen.add(url)
        candidates.push({ url, title: 'Owner-supplied review link' })
      }
    }

    for (const query of queries) {
      if (searchesUsed >= BUDGET.searches || Date.now() > deadline) break
      try {
        searchesUsed++
        const links = await olostepSearch({ query, limit: 10 })
        for (const link of rankLinks(links)) {
          if (!seen.has(link.url)) {
            seen.add(link.url)
            candidates.push(link)
          }
        }
        await emitEvent(analysisId, 'search', 'done', `Searched the web for “${query}”`, {
          query,
          found: links.length,
        })
      } catch (err) {
        await emitEvent(analysisId, 'search', 'failed', `Search failed: ${errorMessage(err)}`)
      }
    }

    if (candidates.length === 0) {
      throw new OlostepError(
        'No review sources found. Try adding a review link or the business website.',
        'no_sources',
        404,
      )
    }

    /* ------------------------------ map ------------------------------- */
    if (input.website && mapsUsed < BUDGET.maps && Date.now() < deadline) {
      try {
        mapsUsed++
        const urls = await olostepMap({ url: input.website })
        const contextPages = urls
          .filter((u) => /(menu|about|contact|services|hours)/i.test(u))
          .slice(0, 2)
        for (const u of contextPages) {
          if (!seen.has(u)) {
            seen.add(u)
            candidates.push({ url: u, title: 'Business site context' })
          }
        }
        await emitEvent(analysisId, 'map', 'done', `Mapped the website: ${urls.length} pages found`, {
          pages: urls.length,
        })
      } catch (err) {
        await emitEvent(analysisId, 'map', 'failed', `Site map failed: ${errorMessage(err)}`)
      }
    }

    /* ----------------------------- fetch ------------------------------ */
    await setAnalysisStatus(analysisId, 'fetching')
    const extracted: (ExtractedReview & { sourceId: string })[] = []
    const sourceIdByUrl = new Map<string, string>()

    for (const candidate of candidates) {
      if (scrapesUsed >= BUDGET.scrapes) {
        stoppedReason = 'scrape budget'
        break
      }
      if (extracted.length >= BUDGET.targetReviews) {
        stoppedReason = 'review target reached'
        break
      }
      if (Date.now() > deadline) {
        stoppedReason = 'time limit'
        break
      }

      const host = safeHost(candidate.url)
      const isReddit = /(^|\.)reddit\.com$/i.test(host)
      const snippet = [candidate.title, candidate.description].filter(Boolean).join(' - ')
      if (isReddit && !snippet) continue

      const sourceId = newId('src')
      sourceIdByUrl.set(candidate.url, sourceId)
      await db.insert(sources).values({
        id: sourceId,
        analysisId,
        url: candidate.url,
        title: candidate.title,
        sourceType: sourceTypeFromUrl(candidate.url),
        status: 'discovered',
      })

      let markdown: string
      let pageTitle = candidate.title
      let sourceLabel = host

      if (isReddit) {
        // Reddit blocks automated reads (403), so use the search result snippet
        // instead of spending a scrape on a page we cannot fetch.
        markdown = [
          `# ${candidate.title ?? host}`,
          '',
          'Search result snippet - the full Reddit page blocks scraping:',
          '',
          candidate.description ?? '',
        ].join('\n')
        sourceLabel = `${host} snippet`
        await emitEvent(
          analysisId,
          'fetch',
          'done',
          `Reading the search snippet for ${host} (Reddit blocks scraping)`,
          { url: candidate.url },
        )
      } else {
        scrapesUsed++
        await emitEvent(analysisId, 'fetch', 'running', `Fetching ${host}`, {
          url: candidate.url,
          page: scrapesUsed,
          of: Math.min(candidates.length, BUDGET.scrapes),
        })
        try {
          const page = await scrapeWithCache(candidate.url)
          markdown = page.markdown
          pageTitle = page.title ?? candidate.title
        } catch (err) {
          await db
            .update(sources)
            .set({ status: 'failed', error: errorMessage(err).slice(0, 500) })
            .where(eq(sources.id, sourceId))
          await emitEvent(
            analysisId,
            'fetch',
            'failed',
            `Could not read ${host}: ${errorMessage(err)}`,
          )
          continue
        }
      }

      try {
        const result = await extractReviewsFromPage({
          businessName: input.businessName,
          city: input.city,
          sourceUrl: candidate.url,
          markdown,
        })
        for (const review of result.reviews) extracted.push({ ...review, sourceId })

        await db
          .update(sources)
          .set({ status: 'fetched', title: pageTitle, reviewCount: result.reviews.length })
          .where(eq(sources.id, sourceId))

        await emitEvent(
          analysisId,
          'extract',
          'done',
          `Extracted ${result.reviews.length} reviews from ${sourceLabel}`,
          { url: candidate.url, reviews: result.reviews.length, total: extracted.length },
        )
      } catch (err) {
        await db
          .update(sources)
          .set({ status: 'failed', error: errorMessage(err).slice(0, 500) })
          .where(eq(sources.id, sourceId))
        await emitEvent(
          analysisId,
          'extract',
          'failed',
          `Could not extract reviews from ${sourceLabel}: ${errorMessage(err)}`,
        )
      }
    }

    /* --------------------------- dedupe ------------------------------- */
    const deduped = new Map<string, ExtractedReview & { sourceId: string }>()
    for (const review of extracted) {
      const key = await hashText(normalizeReviewText(review.text))
      const existing = deduped.get(key)
      if (!existing || metadataScore(review) > metadataScore(existing)) {
        deduped.set(key, review)
      }
    }

    if (deduped.size < BUDGET.minReviews) {
      throw new OlostepError(
        `Only ${deduped.size} reviews found across ${scrapesUsed} pages. We need at least ${BUDGET.minReviews}. Try adding a review link or the business website.`,
        'not_enough_reviews',
        422,
      )
    }

    /* -------------------------- persist ------------------------------- */
    await setAnalysisStatus(analysisId, 'extracting')
    const persisted: { id: string; text: string; rating: number | null }[] = []
    for (const [key, review] of deduped) {
      const id = newId('rev')
      const inserted = await db
        .insert(reviews)
        .values({
          id,
          analysisId,
          sourceId: review.sourceId,
          author: review.author ?? null,
          rating: review.rating ? Math.round(review.rating) : null,
          text: review.text.trim(),
          language: review.language ?? null,
          reviewDate: parseReviewDate(review.date),
          sourceUrl: review.sourceUrl,
          dedupeHash: key,
        })
        .onConflictDoNothing()
        .returning({ id: reviews.id })
      if (inserted[0]) {
        persisted.push({ id, text: review.text.trim(), rating: review.rating ?? null })
      }
    }

    await emitEvent(analysisId, 'dedupe', 'done', `Kept ${persisted.length} unique reviews after dedupe`)

    /* -------------------------- sentiment ----------------------------- */
    const sentiment = await classifySentiment(persisted)
    for (const item of sentiment) {
      const review = persisted[item.index]
      if (!review) continue
      await db
        .update(reviews)
        .set({
          sentiment: item.sentiment,
          sentimentScore: item.score,
          sentimentReason: item.reason,
        })
        .where(eq(reviews.id, review.id))
    }
    await emitEvent(analysisId, 'sentiment', 'done', 'Read sentiment on every review')

    /* ---------------------------- cluster ----------------------------- */
    await setAnalysisStatus(analysisId, 'analyzing')
    const allReviews = await db.select().from(reviews).where(eq(reviews.analysisId, analysisId))
    const negative = allReviews.filter(
      (r) => r.sentiment === 'negative' || (r.sentiment === 'neutral' && (r.rating ?? 3) <= 3),
    )
    const forCluster: ReviewForAnalysis[] = negative.map((r, index) => ({
      index,
      text: r.text,
      rating: r.rating,
      source: safeHost(r.sourceUrl),
      date: r.reviewDate ? r.reviewDate.toISOString().slice(0, 10) : null,
    }))

    let strengths: { label: string; summary: string; reviewIndexes: number[] }[] = []

    if (forCluster.length >= 2) {
      try {
        const cluster = await clusterIssues({
          businessName: input.businessName,
          reviews: forCluster,
        })
        strengths = cluster.strengths

        const scored = cluster.issues
          .map((issue) => {
            const evidence = issue.reviewIndexes
              .map((i) => negative[i])
              .filter((r): r is (typeof negative)[number] => Boolean(r))
            const ages = evidence
              .map((r) => r.reviewDate)
              .filter((d): d is Date => Boolean(d))
              .map((d) => (Date.now() - d.getTime()) / 86_400_000)
            const avgAge = ages.length ? ages.reduce((a, b) => a + b, 0) / ages.length : null
            const breakdown = computeImpact({
              severity: issue.severity,
              evidenceCount: evidence.length,
              negativeReviewCount: negative.length,
              avgAgeDays: avgAge,
            })
            return { issue, evidence, breakdown }
          })
          .sort(
            (a, b) => b.breakdown.impact - a.breakdown.impact || b.evidence.length - a.evidence.length,
          )

        for (const [rank, item] of scored.entries()) {
          const issueId = newId('iss')
          await db.insert(issues).values({
            id: issueId,
            analysisId,
            label: item.issue.label,
            category: item.issue.category,
            summary: item.issue.summary,
            severity: Math.round(item.issue.severity),
            impact: item.breakdown.impact,
            evidenceCount: item.evidence.length,
            breakdown: item.breakdown,
            rank: rank + 1,
          })
          for (const review of item.evidence) {
            await db.insert(issueEvidence).values({
              issueId,
              reviewId: review.id,
              quote: review.text.slice(0, 240),
            })
          }
        }

        await emitEvent(
          analysisId,
          'cluster',
          'done',
          `Grouped complaints into ${scored.length} issues`,
        )
      } catch (err) {
        await emitEvent(
          analysisId,
          'cluster',
          'failed',
          `Could not group complaints: ${errorMessage(err)}`,
        )
      }
    } else {
      await emitEvent(analysisId, 'cluster', 'done', 'No recurring complaints to group')
    }

    const issueRows = await db
      .select()
      .from(issues)
      .where(eq(issues.analysisId, analysisId))
      .orderBy(issues.rank)

    if (issueRows.length > 0) {
      /* ----------------------- recommendations ---------------------- */
      try {
        const recs = await recommendFixes({
          businessName: input.businessName,
          issues: issueRows.map((row, index) => ({
            index,
            label: row.label,
            category: row.category,
            summary: row.summary,
            severity: row.severity,
            evidence: row.evidenceCount,
          })),
        })
        for (const rec of recs) {
          const issue = issueRows[rec.issueIndex]
          if (!issue) continue
          await db.insert(recommendations).values({
            id: newId('rec'),
            issueId: issue.id,
            action: rec.action,
            rationale: rec.rationale,
            effort: rec.effort,
            expectedImpact: rec.expectedImpact,
          })
        }
        await emitEvent(analysisId, 'recommend', 'done', 'Wrote a fix for every issue')
      } catch (err) {
        await emitEvent(
          analysisId,
          'recommend',
          'failed',
          `Could not write recommendations: ${errorMessage(err)}`,
        )
      }

      /* --------------------------- replies -------------------------- */
      let replied = 0
      const replyIssues = issueRows.slice(0, 6)
      for (const [index, issue] of replyIssues.entries()) {
        if (Date.now() > deadline) {
          await emitEvent(
            analysisId,
            'replies',
            'failed',
            'Stopped drafting replies at the analysis time limit',
          )
          break
        }
        await emitEvent(
          analysisId,
          'replies',
          'running',
          `Drafting replies for “${issue.label}” (${index + 1}/${replyIssues.length})`,
        )
        try {
          const evidence = await db
            .select()
            .from(issueEvidence)
            .where(eq(issueEvidence.issueId, issue.id))
            .limit(3)
          const drafts = await draftReplies({
            businessName: input.businessName,
            issueLabel: issue.label,
            quotes: evidence.map((e) => e.quote),
          })
          for (const draft of drafts) {
            await db.insert(replyDrafts).values({
              id: newId('rep'),
              analysisId,
              issueId: issue.id,
              tone: draft.tone,
              content: draft.content,
            })
          }
          replied++
        } catch (err) {
          await emitEvent(
            analysisId,
            'replies',
            'failed',
            `Could not draft a reply for “${issue.label}”: ${errorMessage(err)}`,
          )
        }
      }
      if (replied > 0) {
        await emitEvent(analysisId, 'replies', 'done', `Drafted replies for ${replied} issues`)
      }
    }

    /* ---------------------------- ready ------------------------------- */
    const finalReviews = await db.select().from(reviews).where(eq(reviews.analysisId, analysisId))
    const finalIssues = await db.select().from(issues).where(eq(issues.analysisId, analysisId))
    const finalSources = await db.select().from(sources).where(eq(sources.analysisId, analysisId))
    const counts = {
      positive: finalReviews.filter((r) => r.sentiment === 'positive').length,
      neutral: finalReviews.filter((r) => r.sentiment === 'neutral').length,
      negative: finalReviews.filter((r) => r.sentiment === 'negative').length,
    }
    const rated = finalReviews.filter((r) => r.rating)
    const avgRating = rated.length
      ? Math.round((rated.reduce((a, r) => a + (r.rating ?? 0), 0) / rated.length) * 10) / 10
      : null
    const fetchedSources = finalSources.filter((s) => s.status === 'fetched').length
    const partial = finalSources.some((s) => s.status === 'failed')
    const topIssue = finalIssues.sort((a, b) => a.rank - b.rank)[0]

    const stats = {
      reviewCount: finalReviews.length,
      sourceCount: fetchedSources,
      sourceTotal: finalSources.length,
      avgRating,
      negativeShare: finalReviews.length
        ? Math.round((counts.negative / finalReviews.length) * 100)
        : 0,
      sentiment: counts,
      issues: finalIssues.length,
      strengths,
      budget: { searches: searchesUsed, maps: mapsUsed, scrapes: scrapesUsed },
      stoppedReason,
      elapsedMs: Date.now() - startedAt,
    }

    const summary = `${input.businessName} has ${finalReviews.length} reviews from ${fetchedSources} sources. ${
      finalIssues.length
        ? `${finalIssues.length} recurring issues were found; fix “${topIssue?.label}” first (impact ${topIssue?.impact}).`
        : 'No recurring issues were found.'
    }`

    await setAnalysisStatus(analysisId, 'ready', {
      partial,
      summary,
      stats,
      finishedAt: new Date(),
    })
    await emitEvent(analysisId, 'done', 'done', 'Analysis ready', stats)
  } catch (err) {
    const message = errorMessage(err)
    const code = err instanceof OlostepError ? err.code : 'analysis_failed'
    await setAnalysisStatus(analysisId, 'failed', {
      errorCode: code,
      errorMessage: message,
      finishedAt: new Date(),
    })
    await emitEvent(analysisId, 'failed', 'failed', message)
    console.error(JSON.stringify({ analysisId, step: 'runner', ok: false, code, message }))
  }
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  return 'Something went wrong.'
}

function safeHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}
