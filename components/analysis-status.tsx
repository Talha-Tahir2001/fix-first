'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

import { timeAgo } from '@/lib/format'

/**
 * Live status for an analysis. The layout is rendered once on the server,
 * so it subscribes to the event stream while the run is in flight and
 * refreshes when it ends.
 */
export function AnalysisStatus({
  analysisId,
  initialStatus,
  analyzedAt,
}: {
  analysisId: string
  initialStatus: string
  analyzedAt: Date | string | null
}) {
  const [status, setStatus] = useState(initialStatus)
  const router = useRouter()

  useEffect(() => {
    if (status === 'ready' || status === 'failed') return
    const source = new EventSource(`/api/analyses/${analysisId}/events`)
    source.addEventListener('end', (event) => {
      const data = JSON.parse((event as MessageEvent).data) as { status: string }
      setStatus(data.status)
      source.close()
      router.refresh()
    })
    return () => source.close()
  }, [analysisId, status, router])

  if (status === 'ready') return <span>Analyzed {timeAgo(analyzedAt)}</span>
  if (status === 'failed') return <span className="text-critical">Analysis failed</span>
  return (
    <span className="flex items-center gap-1.5">
      <span className="size-1.5 animate-pulse rounded-full bg-primary" />
      Analyzing…
    </span>
  )
}
