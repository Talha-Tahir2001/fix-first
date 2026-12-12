import Link from 'next/link'
import { IconArrowLeft, IconAlertTriangle } from '@tabler/icons-react'

import { AnalysisCard } from '@/components/analysis-card'
import { getRecentAnalyses } from '@/lib/data'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'All analyses' }

export default async function AnalysesPage() {
  let rows: Awaited<ReturnType<typeof getRecentAnalyses>> = []
  try {
    rows = await getRecentAnalyses()
  } catch {
    rows = []
  }

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b border-border">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center bg-primary text-primary-foreground">
              <IconAlertTriangle className="size-4" />
            </div>
            <span className="font-heading text-sm font-semibold tracking-wide">FixFirst</span>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
          >
            <IconArrowLeft className="size-3" /> New analysis
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <div className="mb-6">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">All analyses</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Every analysis run for this workspace, newest first. Click a card to open it.
          </p>
        </div>

        {rows.length === 0 ? (
          <div className="border border-border bg-card p-10 text-center">
            <p className="text-sm font-medium">No analyses yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Run your first analysis from the home page, or try the demo.
            </p>
            <Link
              href="/"
              className="mt-4 inline-block border border-border px-3 py-1.5 text-xs font-medium hover:border-primary/40 hover:text-primary"
            >
              Back to FixFirst
            </Link>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map(({ analysis, business }) => (
              <AnalysisCard key={analysis.id} analysis={analysis} business={business} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
