import Link from 'next/link'
import { IconArrowUpRight } from '@tabler/icons-react'

import { ImpactChip } from '@/components/impact-chip'
import { Badge } from '@/components/ui/badge'
import { categoryLabel } from '@/lib/format'

export function IssueCard({
  issue,
  action,
  href,
  showRank,
}: {
  issue: {
    id: string
    label: string
    category: string
    summary: string
    impact: number
    evidenceCount: number
    rank: number
  }
  action?: string | null
  href: string
  showRank?: boolean
}) {
  return (
    <Link
      href={href}
      className="group block border border-border bg-card p-4 transition-colors hover:border-primary/50"
    >
      <div className="flex items-start gap-3">
        <ImpactChip impact={issue.impact} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <h3 className="text-sm font-medium group-hover:text-primary">
              {showRank ? <span className="mr-1.5 font-mono text-[11px] text-muted-foreground">#{issue.rank}</span> : null}
              {issue.label}
            </h3>
            <div className="flex items-center gap-2">
              <Badge variant="outline">{categoryLabel(issue.category)}</Badge>
              <span className="text-[11px] whitespace-nowrap text-muted-foreground">
                {issue.evidenceCount} {issue.evidenceCount === 1 ? 'mention' : 'mentions'}
              </span>
            </div>
          </div>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {issue.summary}
          </p>
          {action ? (
            <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed">
              <span className="text-primary">→</span>
              <span className="text-foreground">{action}</span>
            </p>
          ) : null}
        </div>
        <IconArrowUpRight className="mt-1 size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
    </Link>
  )
}
