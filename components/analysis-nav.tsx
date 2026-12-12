'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  { href: '/dashboard', label: 'Overview' },
  { href: '/issues', label: 'Issues' },
  { href: '/reviews', label: 'Reviews' },
  { href: '/ask', label: 'Ask' },
]

export function AnalysisNav({ id, ready }: { id: string; ready: boolean }) {
  const pathname = usePathname()
  const base = `/analysis/${id}`

  return (
    <nav className="-mb-px flex gap-1 overflow-x-auto" aria-label="Analysis sections">
      {TABS.map((tab) => {
        const href = `${base}${tab.href}`
        const active = pathname === href || pathname.startsWith(`${href}/`)
        return (
          <Link
            key={tab.href}
            href={ready ? href : `${base}`}
            aria-current={active ? 'page' : undefined}
            className={[
              'border-b-2 px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors',
              active
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
              ready ? '' : 'pointer-events-none opacity-40',
            ].join(' ')}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
