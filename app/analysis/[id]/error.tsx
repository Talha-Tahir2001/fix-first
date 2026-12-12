'use client'

import { IconRefresh } from '@tabler/icons-react'

export default function AnalysisError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="border border-critical/30 bg-critical-soft/30 p-6 text-center">
      <h2 className="font-heading text-sm font-semibold text-critical">Something broke on this page</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        It may be a temporary database or network problem.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 inline-flex items-center gap-1.5 border border-border bg-card px-3 py-1.5 text-xs font-medium hover:border-primary/40 hover:text-primary"
      >
        <IconRefresh className="size-3.5" /> Try again
      </button>
    </div>
  )
}
