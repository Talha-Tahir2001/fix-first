import 'server-only'
import { eq } from 'drizzle-orm'
import db from '@/db'
import { analyses, analysisEvents } from '@/db/schema'
import { newId } from '@/lib/ids'

export type EventStatus = 'running' | 'done' | 'failed'

export async function emitEvent(
  analysisId: string,
  step: string,
  status: EventStatus,
  message: string,
  payload?: unknown,
) {
  await db.insert(analysisEvents).values({
    id: newId('evt'),
    analysisId,
    step,
    status,
    message,
    payload: payload ?? null,
  })
}

export async function setAnalysisStatus(
  analysisId: string,
  status: string,
  extra: Partial<{
    partial: boolean
    summary: string
    stats: unknown
    errorCode: string
    errorMessage: string
    finishedAt: Date
  }> = {},
) {
  await db
    .update(analyses)
    .set({ status, ...extra })
    .where(eq(analyses.id, analysisId))
}
