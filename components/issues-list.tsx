'use client'

import { useMemo, useState } from 'react'

import { IssueCard } from '@/components/issue-card'
import { categoryLabel } from '@/lib/format'

interface Issue {
  id: string
  label: string
  category: string
  summary: string
  impact: number
  evidenceCount: number
  rank: number
}

export function IssuesList({
  analysisId,
  issues,
  recommendations,
}: {
  analysisId: string
  issues: Issue[]
  recommendations: { issueId: string; action: string }[]
}) {
  const [category, setCategory] = useState('all')
  const recByIssue = useMemo(
    () => new Map(recommendations.map((r) => [r.issueId, r.action])),
    [recommendations],
  )
  const categories = useMemo(
    () => ['all', ...Array.from(new Set(issues.map((i) => i.category)))],
    [issues],
  )
  const filtered = category === 'all' ? issues : issues.filter((i) => i.category === category)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-1.5">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              category === c
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
            }`}
          >
            {c === 'all' ? 'All' : categoryLabel(c)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="border border-border bg-card p-8 text-center">
          <p className="text-sm font-medium">No recurring issues found. That&apos;s a good sign.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              action={recByIssue.get(issue.id)}
              href={`/analysis/${analysisId}/issues/${issue.id}`}
              showRank
            />
          ))}
        </div>
      )}
    </div>
  )
}
