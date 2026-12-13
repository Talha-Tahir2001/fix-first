import Link from 'next/link'
import {
  IconAlertTriangle,
  IconArrowUpRight,
  IconCheck,
  IconExternalLink,
  IconListCheck,
  IconMessageCircle,
  IconQuote,
  IconSparkles,
} from '@tabler/icons-react'

import { AnalysisCard } from '@/components/analysis-card'
import { AnalyzeForm } from '@/components/analyze-form'
import { ImpactChip } from '@/components/impact-chip'
import { ThemeToggle } from '@/components/theme-toggle'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getRecentAnalyses } from '@/lib/data'

export const dynamic = 'force-dynamic'

const ENGINE = [
  {
    title: 'Find the pages',
    body: 'The agent searches the live web with Olostep, maps the business site, and keeps the pages that actually carry reviews.',
  },
  {
    title: 'Read every review',
    body: 'Each page is scraped to clean text and turned into structured reviews: rating, author, date and the source link.',
  },
  {
    title: 'Group the complaints',
    body: 'Negative reviews are clustered into named issues. Synonyms merge, weak one-offs drop, and every issue keeps its quotes.',
  },
  {
    title: 'Rank what to fix',
    body: 'Each issue is scored on severity, frequency, recency and evidence, then paired with a concrete fix and a drafted reply.',
  },
]

const FEATURES = [
  {
    icon: IconQuote,
    title: 'Evidence with every claim',
    body: 'Each issue quote links back to the real review page. No invented problems.',
  },
  {
    icon: IconListCheck,
    title: 'Ranked, not just listed',
    body: 'Impact blends severity, frequency, recency and evidence count, computed in code.',
  },
  {
    icon: IconSparkles,
    title: 'Replies that sound like you',
    body: 'Three tones per issue, editable before you copy. FixFirst never posts for you.',
  },
  {
    icon: IconMessageCircle,
    title: 'Ask your own reviews',
    body: 'Grounded answers with citations, or an honest refusal when the evidence is missing.',
  },
]

const FAQ = [
  {
    q: 'Do I need to paste review links?',
    a: 'No. Give the business name and city and the agent searches the web for you. Add links when you want it to focus on a specific page or platform.',
  },
  {
    q: 'How long does an analysis take?',
    a: 'Usually a few minutes. The progress page streams every step, and pages are cached for 24 hours, so re-runs are instant.',
  },
  {
    q: 'Does it post replies for me?',
    a: 'Never. It drafts them in three tones; you edit and copy them yourself.',
  },
  {
    q: 'What does one analysis use?',
    a: 'At most 2 searches, 1 site map and 8 page reads, with a hard budget enforced in code and a 24-hour page cache.',
  },
  {
    q: 'Can I trust the ranking?',
    a: 'The score is computed in code from severity, frequency, recency and how many independent reviews support the issue, and every issue shows its evidence.',
  },
]

const METRICS = [
  { value: '27', label: 'reviews read' },
  { value: '3', label: 'sources' },
  { value: '4', label: 'issues ranked' },
  { value: '12', label: 'replies drafted' },
]

const SOURCE_COUNTS = [
  ['Google Maps', '12'],
  ['Foodpanda', '10'],
  ['Tripadvisor', '4'],
  ['Facebook', '3'],
  ['Website', '4'],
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
        <nav className="flex items-center gap-4 text-[11px] sm:gap-5">
          <a
            href="#how-it-works"
            className="link-draw hidden text-muted-foreground hover:text-foreground sm:inline"
          >
            How it works
          </a>
          <a
            href="#compare"
            className="link-draw hidden text-muted-foreground hover:text-foreground sm:inline"
          >
            Compare
          </a>
          <a
            href="#faq"
            className="link-draw hidden text-muted-foreground hover:text-foreground sm:inline"
          >
            FAQ
          </a>
          <Link
            href="/analyses"
            className="link-draw text-muted-foreground hover:text-foreground"
          >
            All analyses
          </Link>
          <ThemeToggle />
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6">
        <section
          id="analyze"
          className="grid gap-12 pt-12 pb-12 lg:grid-cols-[1fr_400px] lg:gap-20 lg:pt-16"
        >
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
            <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              <span>No links needed</span>
              <span className="size-0.5 self-center rounded-full bg-muted-foreground/50" />
              <span>Restaurants · clinics · salons · shops</span>
              <span className="size-0.5 self-center rounded-full bg-muted-foreground/50" />
              <span>Every claim cited</span>
            </p>
          </div>

          <section aria-label="Start an analysis">
            <Card className="border-t-2 border-t-primary shadow-[0_1px_2px_rgba(0,0,0,.06)]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Analyze a business</CardTitle>
                  <span className="font-mono text-[10px] text-muted-foreground">NEW / 01</span>
                </div>
                <CardDescription>Name and city are enough. Add links to steer it.</CardDescription>
              </CardHeader>
              <CardContent>
                <AnalyzeForm />
              </CardContent>
            </Card>
          </section>
        </section>

        {/* Product preview */}
        <section aria-label="Product preview" className="pb-14">
          <div className="border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,.05)]">
            <div className="flex items-center gap-2 border-b border-border px-3 py-2">
              <span className="size-2 rounded-full bg-critical/70" />
              <span className="size-2 rounded-full bg-warning/70" />
              <span className="size-2 rounded-full bg-positive/70" />
              <span className="ml-3 flex-1 truncate border border-border bg-background px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                fixfirst.app / analysis / butt-karahi-lahore
              </span>
              <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">
                overview
              </span>
            </div>

            <div className="grid gap-4 p-4 md:grid-cols-[1.5fr_1fr] md:p-5">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <p className="font-heading text-sm font-semibold">Butt Karahi</p>
                    <p className="text-[11px] text-muted-foreground">
                      Lahore · 33 reviews · 5 sources
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <Badge variant="outline">6 issues</Badge>
                    <Badge variant="outline" className="border-primary/30 text-primary">
                      Demo data
                    </Badge>
                  </div>
                </div>

                <div className="border border-border bg-background p-3">
                  <div className="flex items-start gap-2.5">
                    <ImpactChip impact={79} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-medium">Slow service at peak hours</p>
                        <Badge variant="outline">Wait time</Badge>
                        <span className="text-[10px] text-muted-foreground">6 mentions</span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                        “Waited 45 minutes for a table on Saturday night and another 30 for the
                        food.”
                      </p>
                      <p className="mt-1.5 flex items-start gap-1 text-[11px]">
                        <span className="text-primary">→</span>
                        Add one server and one runner on weekend evenings.
                      </p>
                      <p className="mt-1.5 flex items-center gap-1 text-[10px] text-muted-foreground">
                        <IconExternalLink className="size-3" /> google.com/maps · open source
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border border-border bg-background p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-medium">Reply draft · warm</p>
                    <span className="flex items-center gap-1 border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      <IconCheck className="size-3" /> Copied
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                    Thank you for flagging the wait on Saturday night. You are right that 45
                    minutes for a table is too long, and we are adding staff on weekend evenings…
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <div className="border border-border bg-background p-3">
                  <p className="text-[10px] font-medium tracking-widest text-muted-foreground uppercase">
                    Sentiment
                  </p>
                  <div className="mt-2 flex h-2 overflow-hidden">
                    <span className="w-[42%] bg-positive" />
                    <span className="w-[9%] bg-muted-foreground/35" />
                    <span className="w-[49%] bg-critical" />
                  </div>
                  <div className="mt-2 flex justify-between font-mono text-[10px] text-muted-foreground">
                    <span>14 pos</span>
                    <span>3 neu</span>
                    <span>16 neg</span>
                  </div>
                </div>

                <div className="border border-border bg-background p-3">
                  <p className="text-[10px] font-medium tracking-widest text-muted-foreground uppercase">
                    Sources
                  </p>
                  <ul className="mt-2 flex flex-col gap-1.5 text-[11px]">
                    {SOURCE_COUNTS.map(([name, count]) => (
                      <li key={name} className="flex justify-between">
                        <span>{name}</span>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {count}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border border-border bg-background p-3">
                  <p className="text-[10px] font-medium tracking-widest text-muted-foreground uppercase">
                    Budget
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                    2 searches · 1 map · 5 pages
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Proof strip */}
        <section aria-label="Proof points" className="border-y border-border">
          <div className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
              {METRICS.map((metric) => (
                <div key={metric.label} className="flex items-baseline gap-1.5">
                  <span className="font-heading text-lg font-semibold tabular-nums">
                    {metric.value}
                  </span>
                  <span className="text-[10px] tracking-widest text-muted-foreground uppercase">
                    {metric.label}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground">
              From a real run · Live web data by Olostep
            </p>
          </div>
        </section>

        {/* Engine narrative */}
        <section id="how-it-works" className="py-14">
          <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <p className="mb-3 text-[11px] font-medium tracking-[0.18em] text-primary uppercase">
                The engine
              </p>
              <h2 className="font-heading text-2xl font-semibold tracking-tight text-balance">
                How a business name becomes a fix list.
              </h2>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-muted-foreground">
                Four stages, each with a hard budget. Nothing is invented along the way.
              </p>
            </div>
            <div className="flex flex-col">
              {ENGINE.map((step, i) => (
                <div
                  key={step.title}
                  className="grid grid-cols-[2rem_1fr] gap-3 border-t border-border py-4 last:border-b"
                >
                  <span className="font-mono text-[10px] text-muted-foreground">
                    0{i + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-medium">{step.title}</h3>
                    <p className="mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
                      {step.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Comparison */}
        <section id="compare" className="border-t border-border py-14">
          <div className="mb-5 max-w-lg">
            <p className="mb-3 text-[11px] font-medium tracking-[0.18em] text-primary uppercase">
              Compare
            </p>
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              Dashboards report. FixFirst decides.
            </h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="border border-border bg-card p-4">
              <p className="text-[11px] font-medium text-muted-foreground">
                A typical review dashboard
              </p>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-heading text-3xl font-semibold">4.1</span>
                <span className="text-warning">★★★★☆</span>
                <span className="text-[10px] text-muted-foreground">average rating</span>
              </div>
              <div className="mt-3 flex flex-col gap-1.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-2 bg-muted"
                    style={{ width: `${92 - i * 13}%` }}
                  />
                ))}
              </div>
              <p className="mt-3 border-t border-border pt-2 text-[11px] text-muted-foreground">
                It tells you how you are doing, then leaves.
              </p>
            </div>

            <div className="border border-primary/40 bg-card p-4">
              <p className="text-[11px] font-medium text-primary">FixFirst</p>
              <div className="mt-3 flex items-start gap-2">
                <ImpactChip impact={79} />
                <div>
                  <p className="text-xs font-medium">Slow service at peak hours</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    Wait time · 6 mentions · 3 sources
                  </p>
                </div>
              </div>
              <p className="mt-3 border-t border-border pt-2 text-[11px] leading-relaxed text-muted-foreground">
                “Waited 45 minutes for a table on Saturday night…”{' '}
                <span className="text-primary">open source ↗</span>
              </p>
              <p className="mt-2 flex gap-1 text-[11px]">
                <span className="text-primary">→</span>
                Add one server on weekend evenings.
              </p>
              <p className="mt-3 border-t border-border pt-2 text-[11px] text-muted-foreground">
                It tells you what to do next, with proof.
              </p>
            </div>
          </div>
        </section>

        {/* Recent analyses */}
        <section className="border-t border-border pt-6 pb-14">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-lg font-semibold tracking-tight">
                Recent analyses
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Pick up where you left off.</p>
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

        {/* Features */}
        <section className="border-t border-border pt-6 pb-14">
          <div className="mb-4">
            <h2 className="font-heading text-lg font-semibold tracking-tight">
              Built for the decision, not the data dump
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Four things every analysis gives you.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="lift border border-border bg-card p-4">
                <feature.icon className="size-4 text-primary" />
                <h3 className="mt-3 text-sm font-medium">{feature.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {feature.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-t border-border pt-6 pb-16">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
            <div>
              <h2 className="font-heading text-lg font-semibold tracking-tight">
                Questions owners ask
              </h2>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                Short answers before your first run. FixFirst reads Google Maps, Foodpanda,
                TripAdvisor, Facebook and the business&apos;s own site.
              </p>
            </div>
            <div className="flex flex-col">
              {FAQ.map((item, i) => (
                <details
                  key={item.q}
                  className="group border-t border-border py-3 last:border-b"
                  open={i === 0}
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium">
                    {item.q}
                    <span className="text-muted-foreground transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-2 max-w-xl text-xs leading-relaxed text-muted-foreground">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section aria-label="Start an analysis" className="border-t border-border">
          <div className="flex flex-wrap items-center justify-between gap-4 py-10">
            <div>
              <h2 className="font-heading text-xl font-semibold tracking-tight">
                Start with one business.
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Name and city is all it takes. Minutes later you have a ranked fix list.
              </p>
            </div>
            <a
              href="#analyze"
              className="press bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Analyze a business
            </a>
          </div>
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
