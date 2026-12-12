import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  IconAlertTriangle,
  IconExternalLink,
  IconThumbUp,
} from '@tabler/icons-react'

import { IssueCard } from '@/components/issue-card'
import { MonitorCard } from '@/components/monitor-card'
import { SentimentBar } from '@/components/sentiment-bar'
import { StatCard } from '@/components/stat-card'
import { Badge } from '@/components/ui/badge'
import {
  getAnalysisHeader,
  getIssues,
  getMonitors,
  getRecommendations,
  getReviews,
  getSources,
} from '@/lib/data'
import { hostOf } from '@/lib/format'
import type { AnalysisStats } from '@/lib/types'

export const dynamic = 'force-dynamic'

export default async function DashboardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const header = await getAnalysisHeader(id)
  if (!header) redirect('/')
  if (header.analysis.status !== 'ready') redirect(`/analysis/${id}`)

  const [issues, sources, reviews, recommendations, monitorRows] = await Promise.all([
    getIssues(id),
    getSources(id),
    getReviews(id),
    getRecommendations(id),
    getMonitors(id),
  ])

  const stats = (header.analysis.stats ?? {}) as AnalysisStats
  const topIssues = issues.slice(0, 3)
  const recByIssue = new Map(recommendations.map((r) => [r.issueId, r]))
  const strengths = stats.strengths ?? []

  return (
    <div className="flex flex-col gap-8">
      {header.analysis.summary ? (
        <div className="flex items-start justify-between gap-4">
          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
            {header.analysis.summary}
          </p>
          <a
            href={`/analysis/${id}/brief`}
            className="shrink-0 border border-border bg-card px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap hover:border-primary/40 hover:text-primary"
          >
            Export brief
          </a>
        </div>
      ) : null}

      {header.analysis.partial ? (
        <div className="flex items-start gap-2 border border-warning/30 bg-warning-soft/40 px-3 py-2 text-xs text-warning">
          <IconAlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          Some pages could not be fetched. This report is based on the reviews that were read.
        </div>
      ) : null}

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Rating"
          value={stats.avgRating ? `${stats.avgRating}★` : 'n/a'}
          hint={`${reviews.filter((r) => r.rating).length} rated`}
        />
        <StatCard
          label="Reviews"
          value={stats.reviewCount ?? reviews.length}
          hint={`${stats.sourceCount ?? sources.length} sources`}
        />
        <StatCard
          label="Negative"
          value={`${stats.negativeShare ?? 0}%`}
          hint={`${stats.sentiment?.negative ?? 0} of ${stats.reviewCount ?? reviews.length}`}
        />
        <StatCard
          label="Issues"
          value={stats.issues ?? issues.length}
          hint="ranked by impact"
        />
      </section>

      <section>
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="font-heading text-base font-semibold">Fix these first</h2>
            <p className="text-xs text-muted-foreground">
              Ranked by impact: severity, frequency, recency, and evidence.
            </p>
          </div>
          <Link href={`/analysis/${id}/issues`} className="text-xs text-primary hover:underline">
            All issues →
          </Link>
        </div>

        {topIssues.length === 0 ? (
          <div className="border border-border bg-card p-6 text-center">
            <p className="text-sm font-medium">No recurring issues found. That&apos;s a good sign.</p>
            <p className="mt-1 text-xs text-muted-foreground">
              There weren&apos;t enough negative reviews to group.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {topIssues.map((issue) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                action={recByIssue.get(issue.id)?.action}
                href={`/analysis/${id}/issues/${issue.id}`}
              />
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="border border-border bg-card p-4">
          <h2 className="font-heading text-sm font-semibold">What customers love</h2>
          {strengths.length === 0 ? (
            <p className="mt-3 text-xs text-muted-foreground">
              No clear strengths were captured from these reviews.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-3">
              {strengths.map((s) => (
                <li key={s.label} className="flex gap-2.5">
                  <IconThumbUp className="mt-0.5 size-3.5 shrink-0 text-positive" />
                  <div>
                    <p className="text-xs font-medium">{s.label}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                      {s.summary}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border border-border bg-card p-4">
          <h2 className="mb-3 font-heading text-sm font-semibold">Sentiment</h2>
          <SentimentBar
            positive={stats.sentiment?.positive ?? 0}
            neutral={stats.sentiment?.neutral ?? 0}
            negative={stats.sentiment?.negative ?? 0}
          />
          {stats.budget ? (
            <p className="mt-4 border-t border-border pt-3 font-mono text-[10px] text-muted-foreground">
              Budget used: {stats.budget.searches} searches · {stats.budget.maps} map ·{' '}
              {stats.budget.scrapes} pages
            </p>
          ) : null}
        </section>
      </div>

      <section className="border border-border bg-card">
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="font-heading text-sm font-semibold">Where this comes from</h2>
          <span className="text-[11px] text-muted-foreground">{sources.length} sources</span>
        </div>
        <ul className="divide-y divide-border border-t border-border">
          {sources.map((source) => (
            <li key={source.id} className="flex items-center gap-3 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{source.title ?? hostOf(source.url)}</p>
                <p className="truncate text-[11px] text-muted-foreground">{hostOf(source.url)}</p>
              </div>
              <Badge variant="outline">{source.sourceType.replace('_', ' ')}</Badge>
              <span className="w-16 text-right font-mono text-[11px] text-muted-foreground">
                {source.reviewCount} rev
              </span>
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open source ${source.title ?? source.url}`}
                className="text-muted-foreground hover:text-primary"
              >
                <IconExternalLink className="size-3.5" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <MonitorCard
        analysisId={id}
        defaultUrl={sources[0]?.url}
        initial={monitorRows.map((m) => ({
          id: m.id,
          url: m.url,
          status: m.status,
          cadence: m.cadence,
          createdAt: m.createdAt.toISOString(),
        }))}
      />
    </div>
  )
}
