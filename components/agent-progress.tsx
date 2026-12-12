'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  IconCheck,
  IconCircle,
  IconLoader2,
  IconRefresh,
  IconX,
} from '@tabler/icons-react'

import { Button } from '@/components/ui/button'

interface AgentEvent {
  id: string
  step: string
  status: 'running' | 'done' | 'failed'
  message: string
  payload?: unknown
  createdAt: string
}

export function AgentProgress({
  analysisId,
  initialEvents,
  initialStatus,
  errorMessage,
}: {
  analysisId: string
  initialEvents: AgentEvent[]
  initialStatus: string
  errorMessage?: string | null
}) {
  const router = useRouter()
  const [events, setEvents] = useState<AgentEvent[]>(initialEvents)
  const [status, setStatus] = useState(initialStatus)
  const [error, setError] = useState<string | null>(errorMessage ?? null)
  const [connected, setConnected] = useState(false)
  const feedRef = useRef<HTMLDivElement>(null)

  const done = status === 'ready' || status === 'failed'

  useEffect(() => {
    if (done) return
    const source = new EventSource(`/api/analyses/${analysisId}/events`)

    source.onopen = () => setConnected(true)

    source.addEventListener('step', (event) => {
      const data = JSON.parse((event as MessageEvent).data) as AgentEvent
      setEvents((prev) => (prev.some((e) => e.id === data.id) ? prev : [...prev, data]))
    })

    source.addEventListener('end', (event) => {
      const data = JSON.parse((event as MessageEvent).data) as {
        status: string
        partial?: boolean
        error?: string | null
      }
      setStatus(data.status)
      if (data.error) setError(data.error)
      source.close()
      if (data.status === 'ready') {
        setTimeout(() => router.push(`/analysis/${analysisId}/dashboard`), 900)
      }
    })

    source.onerror = () => {
      // EventSource reconnects automatically; the server replays unseen events.
      setConnected(false)
    }

    return () => source.close()
  }, [analysisId, done, router])

  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight })
  }, [events.length])

  const reviewTotal = events.reduce((max, e) => {
    const payload = e.payload as { total?: number } | null
    return payload?.total && payload.total > max ? payload.total : max
  }, 0)

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-semibold">
            {status === 'ready' ? 'Done' : status === 'failed' ? 'Analysis stopped' : 'The agent is working'}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {status === 'failed'
              ? 'Here is where it stopped and why.'
              : 'This page updates live as pages are found and read.'}
          </p>
        </div>
        {!done ? (
          <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span
              className={`size-1.5 rounded-full ${connected ? 'bg-positive' : 'animate-pulse bg-warning'}`}
            />
            {connected ? 'Live' : 'Connecting'}
          </span>
        ) : null}
      </div>

      {status === 'failed' ? (
        <div className="mb-6 border border-critical/30 bg-critical-soft/40 p-4">
          <div className="flex items-start gap-2">
            <IconX className="mt-0.5 size-4 shrink-0 text-critical" />
            <div>
              <p className="text-sm font-medium text-critical">The analysis could not finish</p>
              <p className="mt-1 text-xs leading-relaxed text-critical/80">
                {error ?? 'Something went wrong.'}
              </p>
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => router.push('/')}
                >
                  <IconRefresh /> Start a new analysis
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div
        ref={feedRef}
        aria-live="polite"
        className="max-h-[60vh] overflow-y-auto border border-border bg-card"
      >
        {events.length === 0 ? (
          <div className="flex items-center gap-2 px-4 py-6 text-xs text-muted-foreground">
            <IconLoader2 className="size-3.5 animate-spin" /> Starting the agent…
          </div>
        ) : (
          <ol className="divide-y divide-border">
            {events.map((event) => (
              <li key={event.id} className="flex items-start gap-3 px-4 py-2.5">
                <span className="mt-0.5">
                  {event.status === 'done' ? (
                    <IconCheck className="size-3.5 text-positive" />
                  ) : event.status === 'failed' ? (
                    <IconX className="size-3.5 text-critical" />
                  ) : event.status === 'running' ? (
                    <IconLoader2 className="size-3.5 animate-spin text-primary" />
                  ) : (
                    <IconCircle className="size-3.5 text-muted-foreground" />
                  )}
                </span>
                <span
                  className={`min-w-0 flex-1 text-xs leading-relaxed ${
                    event.status === 'failed'
                      ? 'text-critical'
                      : event.status === 'running'
                        ? 'text-foreground'
                        : 'text-muted-foreground'
                  }`}
                >
                  {event.message}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-muted-foreground/60">
                  {new Date(event.createdAt).toLocaleTimeString('en-GB', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground">
        <span>
          {reviewTotal} reviews extracted ·{' '}
        {events.filter((e) => e.step === 'extract' && e.status === 'done').length} pages read
        </span>
        {!done ? <span>Budget: 2 searches · 1 map · 8 pages</span> : null}
      </div>
    </div>
  )
}
