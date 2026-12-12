import { eq } from 'drizzle-orm'
import db from '@/db'
import { analyses, monitors } from '@/db/schema'
import { newId } from '@/lib/ids'
import { olostepCreateMonitor } from '@/lib/olostep/client'

export const maxDuration = 60

export async function POST(request: Request) {
  let body: { analysisId?: string; url?: string }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const { analysisId, url } = body
  if (!analysisId || !url) {
    return Response.json({ error: 'analysisId and url are required.' }, { status: 400 })
  }

  const analysis = (await db.select().from(analyses).where(eq(analyses.id, analysisId)).limit(1))[0]
  if (!analysis) return Response.json({ error: 'Analysis not found.' }, { status: 404 })

  if (!process.env.OLOSTEP_API_KEY) {
    return Response.json(
      { error: 'OLOSTEP_API_KEY is not configured, so a monitor cannot be created.' },
      { status: 400 },
    )
  }

  try {
    const monitor = await olostepCreateMonitor({
      query: `Watch ${url} for new or changed customer reviews and notify me when they change`,
      frequency: 'every day at 9am',
    })

    const id = newId('mon')
    await db.insert(monitors).values({
      id,
      analysisId,
      olostepMonitorId: monitor.id,
      url,
      cadence: 'daily',
      status: monitor.status,
    })

    return Response.json({ monitorId: id, olostepId: monitor.id, status: monitor.status })
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Could not create the monitor.' },
      { status: 502 },
    )
  }
}

export async function GET(request: Request) {
  const analysisId = new URL(request.url).searchParams.get('analysisId')
  if (!analysisId) return Response.json({ monitors: [] })
  const rows = await db.select().from(monitors).where(eq(monitors.analysisId, analysisId))
  return Response.json({ monitors: rows })
}
