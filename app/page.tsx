import Link from 'next/link'
import {
  IconAlertTriangle,
  IconArrowUpRight,
  IconListCheck,
  IconSearch,
  IconSparkles,
} from '@tabler/icons-react'

import { AnalysisCard } from '@/components/analysis-card'
import { AnalyzeForm } from '@/components/analyze-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getRecentAnalyses } from '@/lib/data'

export const dynamic = 'force-dynamic'

const STEPS = [
  {
    icon: IconSearch,
    title: 'Find the reviews',
    body: 'An agent searches the live web, maps the business site, and reads review pages with Olostep.',
  },
  {
    icon: IconListCheck,
    title: 'Group the complaints',
    body: 'Every review is read, deduplicated, and clustered into recurring issues you can act on.',
  },
  {
    icon: IconSparkles,
    title: 'Get the fix list',
    body: 'Issues are ranked by impact, with evidence links and owner replies ready to copy.',
  },
]

export default async function Page() {
  let recent: Awaited<ReturnType<typeof getRecentAnalyses>> = []
  try {
    recent = await getRecentAnalyses(3)
  } catch {
    recent = []
  }

  return (
    <div className="relative flex min-h-svh flex-col">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_1px_1px,color-mix(in_oklch,var(--foreground),transparent_91%)_1px,transparent_0)] [background-size:26px_26px] opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_75%)]"
      />

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center bg-primary text-primary-foreground">
            <IconAlertTriangle className="size-4" />
          </div>
          <span className="font-heading text-sm font-semibold tracking-wide">FixFirst</span>
        </Link>
        <nav className="flex items-center gap-5 text-[11px]">
          <Link
            href="/analyses"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            All analyses
          </Link>
          <span className="hidden items-center gap-1.5 text-muted-foreground sm:flex">
            <span className="size-1.5 rounded-full bg-positive" />
            Live web data by Olostep
          </span>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6">
        <section className="grid gap-12 pt-12 pb-16 lg:grid-cols-[1fr_400px] lg:gap-20 lg:pt-20">
          <div className="flex flex-col justify-center">
            <p className="mb-5 flex items-center gap-2.5 text-[11px] font-medium tracking-[0.18em] text-primary uppercase">
              <span className="h-px w-6 bg-primary" />
              Agents at Work · 24h with Olostep
            </p>
            <h1 className="font-heading text-5xl leading-[0.98] font-semibold tracking-[-0.02em] text-balance sm:text-6xl">
              Know what to fix first.
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-muted-foreground">
              Your reviews, ranked into a to-do list. FixFirst reads public reviews across the
              web, groups the complaints, and hands you the fixes that matter, with proof and
              replies.
            </p>

            <div className="mt-10 flex flex-col">
              {STEPS.map((step, i) => (
                <div
                  key={step.title}
                  className="group flex gap-4 border-t border-border py-4 last:border-b"
                >
                  <div className="flex w-8 shrink-0 flex-col items-start gap-1">
                    <span className="font-mono text-[10px] text-muted-foreground">0{i + 1}</span>
                    <step.icon className="size-4 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-sm font-medium">{step.title}</h2>
                    <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                      {step.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-muted-foreground">
              <span>Ranked by impact</span>
              <span className="size-0.5 rounded-full bg-muted-foreground/50" />
              <span>Every claim cited</span>
              <span className="size-0.5 rounded-full bg-muted-foreground/50" />
              <span>Replies drafted</span>
              <span className="size-0.5 rounded-full bg-muted-foreground/50" />
              <span>Restaurants · clinics · salons · shops</span>
            </div>
          </div>

          <section className="lg:pt-1" aria-label="Start an analysis">
            <Card className="border-t-2 border-t-primary shadow-[0_1px_2px_rgba(0,0,0,.06)]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Analyze a business</CardTitle>
                  <span className="font-mono text-[10px] text-muted-foreground">NEW / 01</span>
                </div>
                <CardDescription>
                  Enter a name and city. Add links if you already know where the reviews live.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AnalyzeForm />
              </CardContent>
            </Card>
          </section>
        </section>

        <section className="border-t border-border pt-6 pb-16">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-lg font-semibold tracking-tight">Recent analyses</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Pick up where you left off.
              </p>
            </div>
            <Link
              href="/analyses"
              className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-primary"
            >
              View all <IconArrowUpRight className="size-3" />
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="border border-dashed border-border bg-card/50 px-6 py-8 text-center">
              <p className="text-xs text-muted-foreground">
                No analyses yet. Run your first one above, or{' '}
                <a href="/api/demo" className="text-primary hover:underline">
                  try the demo
                </a>
                .
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recent.map(({ analysis, business }) => (
                <AnalysisCard key={analysis.id} analysis={analysis} business={business} />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-5 text-[11px] text-muted-foreground">
          <span>FixFirst · Know what to fix first.</span>
          <span>Built at Agents at Work · Live web data by Olostep</span>
        </div>
      </footer>
    </div>
  )
}
