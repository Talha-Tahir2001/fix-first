import Link from 'next/link'
import { notFound } from 'next/navigation'
import { IconAlertTriangle, IconMapPin } from '@tabler/icons-react'

import { AnalysisNav } from '@/components/analysis-nav'
import { AnalysisStatus } from '@/components/analysis-status'
import { ThemeToggle } from '@/components/theme-toggle'
import { Badge } from '@/components/ui/badge'
import { getAnalysisHeader } from '@/lib/data'

export default async function AnalysisLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const header = await getAnalysisHeader(id)
  if (!header) notFound()

  const { analysis, business } = header

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b border-border bg-card/60">
        <div className="mx-auto w-full max-w-5xl px-6">
          <div className="flex items-center justify-between py-3">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex size-6 items-center justify-center bg-primary text-primary-foreground">
                <IconAlertTriangle className="size-3.5" />
              </div>
              <span className="font-heading text-xs font-semibold tracking-wide">FixFirst</span>
            </Link>
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
              {analysis.isDemo ? (
                <Badge variant="outline" className="border-primary/30 text-primary">
                  Demo data
                </Badge>
              ) : null}
              <AnalysisStatus
                analysisId={id}
                initialStatus={analysis.status}
                analyzedAt={analysis.finishedAt ?? analysis.startedAt}
              />
              <ThemeToggle />
            </div>
          </div>

          <div className="pt-2 pb-4">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="font-heading text-xl font-semibold tracking-tight">
                {business?.name ?? 'Business'}
              </h1>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <IconMapPin className="size-3" />
                {business?.city ?? 'Lahore'}
              </span>
              {analysis.partial ? (
                <Badge variant="outline" className="border-warning/40 text-warning">
                  Partial data
                </Badge>
              ) : null}
            </div>
          </div>

          <AnalysisNav id={id} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">{children}</main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-6 py-4 text-[11px] text-muted-foreground">
          <span>FixFirst · Know what to fix first.</span>
          <span>Live web data by Olostep</span>
        </div>
      </footer>
    </div>
  )
}
