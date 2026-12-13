import { eq } from 'drizzle-orm'
import db from '@/db'
import { analyses, analysisEvents } from '@/db/schema'
import { reconcileStaleAnalysis } from '@/lib/agent/reconcile'

export const maxDuration = 300

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const analysis = (await db.select().from(analyses).where(eq(analyses.id, id)).limit(1))[0]
  if (!analysis) {
    return Response.json({ error: 'Analysis not found.' }, { status: 404 })
  }

  const encoder = new TextEncoder()
  const startedAt = Date.now()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) =>
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`))
      const seen = new Set<string>()

      try {
        while (!request.signal.aborted) {
          const rows = await db
            .select()
            .from(analysisEvents)
            .where(eq(analysisEvents.analysisId, id))
            .orderBy(analysisEvents.createdAt)

          for (const row of rows) {
            if (seen.has(row.id)) continue
            seen.add(row.id)
            send('step', row)
          }

          const current = (
            await db
              .select({
                status: analyses.status,
                partial: analyses.partial,
                error: analyses.errorMessage,
                startedAt: analyses.startedAt,
              })
              .from(analyses)
              .where(eq(analyses.id, id))
              .limit(1)
          )[0]

          if (current && current.status !== 'ready' && current.status !== 'failed') {
            const reconciled = await reconcileStaleAnalysis({
              id,
              status: current.status,
              startedAt: current.startedAt,
            })
            if (reconciled.changed) {
              send('end', {
                status: reconciled.status,
                partial: reconciled.partial,
                error: reconciled.errorMessage,
              })
              break
            }
          }

          if (current && (current.status === 'ready' || current.status === 'failed')) {
            send('end', {
              status: current.status,
              partial: current.partial,
              error: current.error,
            })
            break
          }

          if (Date.now() - startedAt > 290_000) break
          await new Promise((resolve) => setTimeout(resolve, 1000))
        }
      } catch (err) {
        send('error', { message: err instanceof Error ? err.message : 'Stream failed' })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
