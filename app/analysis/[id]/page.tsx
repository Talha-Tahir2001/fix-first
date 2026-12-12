import { redirect } from 'next/navigation'
import { asc, eq } from 'drizzle-orm'

import { AgentProgress } from '@/components/agent-progress'
import db from '@/db'
import { analysisEvents } from '@/db/schema'
import { getAnalysisHeader } from '@/lib/data'

export const dynamic = 'force-dynamic'

export default async function ProgressPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const header = await getAnalysisHeader(id)
  if (!header) redirect('/')

  if (header.analysis.status === 'ready') {
    redirect(`/analysis/${id}/dashboard`)
  }

  const events = await db
    .select()
    .from(analysisEvents)
    .where(eq(analysisEvents.analysisId, id))
    .orderBy(asc(analysisEvents.createdAt))

  return (
    <AgentProgress
      analysisId={id}
      initialStatus={header.analysis.status}
      errorMessage={header.analysis.errorMessage}
      initialEvents={events.map((e) => ({
        id: e.id,
        step: e.step,
        status: e.status as 'running' | 'done' | 'failed',
        message: e.message,
        payload: e.payload,
        createdAt: e.createdAt.toISOString(),
      }))}
    />
  )
}
