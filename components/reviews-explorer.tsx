'use client'

import { useMemo, useState } from 'react'
import { IconExternalLink, IconSearch } from '@tabler/icons-react'

import { Stars } from '@/components/stars'
import { Input } from '@/components/ui/input'
import { formatDate, hostOf } from '@/lib/format'

interface Review {
  id: string
  author: string | null
  rating: number | null
  text: string
  sentiment: string | null
  sourceUrl: string
  reviewDate: Date | string | null
}

const SENTIMENT_STYLE: Record<string, string> = {
  positive: 'border-positive/30 bg-positive-soft/50 text-positive',
  neutral: 'border-border bg-muted text-muted-foreground',
  negative: 'border-critical/30 bg-critical-soft/50 text-critical',
}

const PAGE_SIZE = 25

export function ReviewsExplorer({
  reviews,
  tags,
  issues,
}: {
  reviews: Review[]
  tags: Record<string, { label: string; issueId: string }[]>
  issues: { id: string; label: string }[]
}) {
  const [query, setQuery] = useState('')
  const [sentiment, setSentiment] = useState('all')
  const [source, setSource] = useState('all')
  const [issue, setIssue] = useState('all')
  const [visible, setVisible] = useState(PAGE_SIZE)

  const sourceHosts = useMemo(
    () => Array.from(new Set(reviews.map((r) => hostOf(r.sourceUrl)))).sort(),
    [reviews],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return reviews.filter((r) => {
      if (sentiment !== 'all' && r.sentiment !== sentiment) return false
      if (source !== 'all' && hostOf(r.sourceUrl) !== source) return false
      if (issue !== 'all' && !(tags[r.id] ?? []).some((t) => t.issueId === issue)) return false
      if (q && !`${r.text} ${r.author ?? ''}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [reviews, query, sentiment, source, issue, tags])

  const shown = filtered.slice(0, visible)
  const selectClass =
    'h-8 border border-input bg-transparent px-2 text-xs outline-none focus-visible:border-ring'
  const reset = () => {
    setQuery('')
    setSentiment('all')
    setSource('all')
    setIssue('all')
    setVisible(PAGE_SIZE)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <IconSearch className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setVisible(PAGE_SIZE)
            }}
            placeholder="Search reviews…"
            className="pl-8"
            aria-label="Search reviews"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter by sentiment"
            className={selectClass}
            value={sentiment}
            onChange={(e) => {
              setSentiment(e.target.value)
              setVisible(PAGE_SIZE)
            }}
          >
            <option value="all">All sentiment</option>
            <option value="positive">Positive</option>
            <option value="neutral">Neutral</option>
            <option value="negative">Negative</option>
          </select>
          <select
            aria-label="Filter by source"
            className={selectClass}
            value={source}
            onChange={(e) => {
              setSource(e.target.value)
              setVisible(PAGE_SIZE)
            }}
          >
            <option value="all">All sources</option>
            {sourceHosts.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by issue"
            className={selectClass}
            value={issue}
            onChange={(e) => {
              setIssue(e.target.value)
              setVisible(PAGE_SIZE)
            }}
          >
            <option value="all">All issues</option>
            {issues.map((i) => (
              <option key={i.id} value={i.id}>
                {i.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="font-mono text-[10px] text-muted-foreground">
        {filtered.length} of {reviews.length} reviews
        {filtered.length !== reviews.length ? (
          <button type="button" onClick={reset} className="ml-2 text-primary hover:underline">
            clear filters
          </button>
        ) : null}
      </p>

      {shown.length === 0 ? (
        <div className="border border-border bg-card p-8 text-center text-xs text-muted-foreground">
          No reviews match these filters.
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {shown.map((review) => (
            <li key={review.id} className="border border-border bg-card p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <Stars rating={review.rating} />
                <span className="text-[11px] font-medium">{review.author ?? 'Anonymous'}</span>
                <span className="text-[10px] text-muted-foreground">
                  {formatDate(review.reviewDate)}
                </span>
                {review.sentiment ? (
                  <span
                    className={`border px-1.5 py-0.5 text-[10px] capitalize ${SENTIMENT_STYLE[review.sentiment] ?? ''}`}
                  >
                    {review.sentiment}
                  </span>
                ) : null}
                <span className="ml-auto flex items-center gap-1 text-[10px] text-muted-foreground">
                  <a
                    href={review.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 hover:text-primary"
                  >
                    {hostOf(review.sourceUrl)}
                    <IconExternalLink className="size-3" />
                  </a>
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-foreground/90">{review.text}</p>
              {(tags[review.id] ?? []).length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1">
                  {(tags[review.id] ?? []).map((t) => (
                    <span
                      key={t.issueId}
                      className="border border-primary/30 bg-primary/5 px-1.5 py-0.5 text-[10px] text-primary"
                    >
                      {t.label}
                    </span>
                  ))}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {visible < filtered.length ? (
        <button
          type="button"
          onClick={() => setVisible((v) => v + PAGE_SIZE)}
          className="self-center border border-border bg-card px-3 py-1.5 text-[11px] font-medium hover:border-primary/40 hover:text-primary"
        >
          Load more ({filtered.length - visible} left)
        </button>
      ) : null}
    </div>
  )
}
