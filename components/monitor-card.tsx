'use client'

import { useState } from 'react'
import { IconBell, IconLoader2 } from '@tabler/icons-react'

import { Button } from '@/components/ui/button'

interface Monitor {
  id: string
  url: string
  status: string
  cadence: string
  createdAt: string
}

export function MonitorCard({
  analysisId,
  defaultUrl,
  initial,
}: {
  analysisId: string
  defaultUrl?: string
  initial: Monitor[]
}) {
  const [monitors, setMonitors] = useState(initial)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function track() {
    if (!defaultUrl || pending) return
    setPending(true)
    setError(null)
    try {
      const res = await fetch('/api/monitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ analysisId, url: defaultUrl }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Could not create the monitor.')
      setMonitors((prev) => [
        ...prev,
        {
          id: data.monitorId,
          url: defaultUrl,
          status: data.status,
          cadence: 'daily',
          createdAt: new Date().toISOString(),
        },
      ])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the monitor.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex gap-2.5">
          <IconBell className="mt-0.5 size-4 text-primary" />
          <div>
            <h2 className="font-heading text-sm font-semibold">Track this business daily</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              An Olostep monitor checks a review page every day and alerts you when it changes.
            </p>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={track} disabled={pending || !defaultUrl}>
          {pending ? <IconLoader2 className="animate-spin" /> : null}
          {pending ? 'Creating…' : 'Track'}
        </Button>
      </div>

      {error ? <p className="mt-2 text-[11px] text-critical">{error}</p> : null}

      {monitors.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-1.5 border-t border-border pt-3">
          {monitors.map((m) => (
            <li key={m.id} className="flex items-center gap-2 text-[11px]">
              <span className="size-1.5 rounded-full bg-positive" />
              <span className="truncate text-muted-foreground">{m.url}</span>
              <span className="ml-auto shrink-0 font-mono text-[10px] text-muted-foreground">
                {m.cadence} · {m.status}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
