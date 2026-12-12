import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { IconArrowLeft, IconExternalLink, IconMapPin } from '@tabler/icons-react'

import { ImpactChip } from '@/components/impact-chip'
import { ReplyDrafts } from '@/components/reply-drafts'
import { Stars } from '@/components/stars'
import { Badge } from '@/components/ui/badge'
import { getAnalysisHeader, getIssueDetail } from '@/lib/data'
import { categoryLabel, formatDate, hostOf } from '@/lib/format'

export const dynamic = 'force-dynamic'

function BreakdownRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-20 text-[11px] text-muted-foreground">{label}</span>
      <div className="h-1.5 flex-1 bg-muted">
        <div className="h-full bg-primary" style={{ width: `${Math.min(100, value)}%` }} />
      </div>
      <span className="w-7 text-right font-mono text-[10px] text-muted-foreground tabular-nums">
        {value}
      </span>
    </div>
  )
}

export default async function IssueDetailPage({
  params,
}: {
  params: Promise<{ id: string; issueId: string }>
}) {
  const { id, issueId } = await params
  const header = await getAnalysisHeader(id)
  if (!header) redirect('/')
  if (header.analysis.status !== 'ready') redirect(`/analysis/${id}`)

  const detail = await getIssueDetail(id, issueId)
  if (!detail) notFound()

  const { issue, evidence, recommendation, replies } = detail
  const breakdown = (issue.breakdown ?? null) as {
    severity?: number
    frequency?: number
    recency?: number
    confidence?: number
  } | null

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Link
        href={`/analysis/${id}/issues`}
        className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
      >
        <IconArrowLeft className="size-3" /> All issues
      </Link>

      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-lg font-semibold">{issue.label}</h2>
            <Badge variant="outline">{categoryLabel(issue.category)}</Badge>
          </div>
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-muted-foreground">
            {issue.summary}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <ImpactChip impact={issue.impact} size="lg" />
          <span className="text-[10px] text-muted-foreground">impact</span>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="border border-border bg-card p-4">
          <h3 className="mb-3 font-heading text-xs font-semibold">Impact breakdown</h3>
          <div className="flex flex-col gap-2.5">
            <BreakdownRow label="Severity" value={breakdown?.severity ?? 0} />
            <BreakdownRow label="Frequency" value={breakdown?.frequency ?? 0} />
            <BreakdownRow label="Recency" value={breakdown?.recency ?? 0} />
            <BreakdownRow label="Confidence" value={breakdown?.confidence ?? 0} />
          </div>
          <p className="mt-3 border-t border-border pt-2 font-mono text-[10px] text-muted-foreground">
            0.35 severity + 0.30 freq + 0.20 recency + 0.15 confidence
          </p>
        </section>

        <section className="border border-border bg-card p-4">
          <h3 className="mb-2 font-heading text-xs font-semibold">Recommended fix</h3>
          {recommendation ? (
            <>
              <p className="flex items-start gap-1.5 text-xs leading-relaxed">
                <span className="text-primary">→</span>
                {recommendation.action}
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                {recommendation.rationale}
              </p>
              <div className="mt-3 flex gap-2">
                <Badge variant="outline">Effort: {recommendation.effort}</Badge>
                <Badge variant="outline">Impact: {recommendation.expectedImpact}</Badge>
              </div>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">No recommendation was generated.</p>
          )}
        </section>
      </div>

      <section>
        <h3 className="mb-3 font-heading text-sm font-semibold">
          Evidence <span className="font-mono text-xs text-muted-foreground">({evidence.length})</span>
        </h3>
        <div className="flex flex-col gap-2">
          {evidence.map(({ quote, review }) => (
            <blockquote key={review.id} className="border border-border bg-card p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Stars rating={review.rating} />
                  <span className="text-[11px] font-medium">{review.author ?? 'Anonymous'}</span>
                  <span className="text-[10px] text-muted-foreground">
                    {formatDate(review.reviewDate)}
                  </span>
                </div>
                <a
                  href={review.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-primary"
                >
                  <IconMapPin className="size-3" />
                  {hostOf(review.sourceUrl)}
                  <IconExternalLink className="size-3" />
                </a>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-foreground/90">“{quote}”</p>
            </blockquote>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-3 font-heading text-sm font-semibold">Reply drafts</h3>
        <ReplyDrafts
          issueId={issue.id}
          initial={replies.map((r) => ({ tone: r.tone, content: r.content }))}
        />
      </section>
    </div>
  )
}
