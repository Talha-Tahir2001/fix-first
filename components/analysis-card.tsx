import Link from 'next/link'
import { IconArrowUpRight, IconMapPin, IconStar } from '@tabler/icons-react'

import { Badge } from '@/components/ui/badge'
import { timeAgo } from '@/lib/format'
import type { AnalysisStats } from '@/lib/types'

interface AnalysisLike {
  id: string
  status: string
  isDemo: boolean
  partial: boolean
  summary: string | null
  stats: unknown
  startedAt: Date | string
  finishedAt: Date | string | null
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'ready') {
    return (
      <Badge variant="outline" className="border-positive/40 text-positive">
        Ready
      </Badge>
    )
  }
  if (status === 'failed') {
    return (
      <Badge variant="outline" className="border-critical/40 text-critical">
        Failed
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className="border-primary/40 text-primary">
      <span className="size-1.5 animate-pulse rounded-full bg-primary" /> Analyzing
    </Badge>
  )
}

export function AnalysisCard({
  analysis,
  business,
}: {
  analysis: AnalysisLike
  business: { name: string; city: string }
}) {
  const stats = (analysis.stats ?? null) as AnalysisStats | null
  const href =
    analysis.status === 'ready'
      ? `/analysis/${analysis.id}/dashboard`
      : `/analysis/${analysis.id}`

  return (
    <Link
      href={href}
      className="group flex min-h-36 flex-col border border-border bg-card p-4 transition-colors hover:border-primary/50"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-heading text-sm font-semibold group-hover:text-primary">
            {business.name}
          </h3>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
            <IconMapPin className="size-3" />
            {business.city}
            {analysis.isDemo ? <span className="ml-1 text-primary">· demo</span> : null}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <StatusBadge status={analysis.status} />
          <span className="text-[10px] text-muted-foreground">
            {timeAgo(analysis.finishedAt ?? analysis.startedAt)}
          </span>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
        {analysis.summary ??
          (analysis.status === 'failed'
            ? 'This analysis did not finish. Open it to see why.'
            : 'The agent is working on this analysis…')}
      </p>

      <div className="mt-auto flex items-center gap-4 border-t border-border pt-2.5 font-mono text-[10px] text-muted-foreground">
        {stats ? (
          <>
            <span className="flex items-center gap-1">
              <IconStar className="size-3" />
              {stats.avgRating ?? 'n/a'}
            </span>
            <span>{stats.reviewCount} reviews</span>
            <span>{stats.issues} issues</span>
            {analysis.partial ? <span className="text-warning">partial</span> : null}
          </>
        ) : (
          <span>{analysis.status === 'failed' ? 'Did not finish' : 'Running…'}</span>
        )}
        <IconArrowUpRight className="ml-auto size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
    </Link>
  )
}
