import { eq } from 'drizzle-orm'
import { streamText } from 'ai'
import db from '@/db'
import { analyses, businesses, chatMessages } from '@/db/schema'
import { getModel } from '@/lib/ai'
import { newId } from '@/lib/ids'
import { askSchema } from '@/lib/schemas'
import { buildAskContext, buildPrompt, REFUSAL } from '@/lib/agent/ask'

export const maxDuration = 120

const CITATIONS_MARKER = '\u0000CITATIONS'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const analysis = (await db.select().from(analyses).where(eq(analyses.id, id)).limit(1))[0]
  if (!analysis) return Response.json({ error: 'Analysis not found.' }, { status: 404 })
  if (analysis.status !== 'ready') {
    return Response.json({ error: 'Analysis is not ready yet.' }, { status: 409 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }
  const parsed = askSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ error: 'Invalid question.' }, { status: 400 })
  }
  const question = parsed.data.question

  const business = (
    await db.select().from(businesses).where(eq(businesses.id, analysis.businessId)).limit(1)
  )[0]

  const { context, issueSummary, citations, topScore } = await buildAskContext(id, question)

  await db.insert(chatMessages).values({
    id: newId('msg'),
    analysisId: id,
    role: 'user',
    content: question,
    citations: null,
  })

  const encoder = new TextEncoder()
  const saveAssistant = async (content: string, cites: unknown) => {
    await db.insert(chatMessages).values({
      id: newId('msg'),
      analysisId: id,
      role: 'assistant',
      content,
      citations: cites as never,
    })
  }

  // No matching evidence: refuse honestly instead of hallucinating.
  if (topScore === 0) {
    const stream = new ReadableStream({
      async start(controller) {
        controller.enqueue(encoder.encode(REFUSAL))
        controller.enqueue(encoder.encode(`\n\n${CITATIONS_MARKER}[]`))
        controller.close()
        await saveAssistant(REFUSAL, [])
      },
    })
    return new Response(stream, { headers: streamHeaders })
  }

  const result = streamText({
    model: getModel(),
    temperature: 0.2,
    prompt: buildPrompt({
      businessName: business?.name ?? 'this business',
      question,
      context,
      issueSummary,
    }),
  })

  const stream = new ReadableStream({
    async start(controller) {
      let full = ''
      try {
        for await (const chunk of result.textStream) {
          full += chunk
          controller.enqueue(encoder.encode(chunk))
        }
      } catch {
        const fallback = 'The answer failed to generate. Please retry.'
        full += fallback
        controller.enqueue(encoder.encode(fallback))
      }
      controller.enqueue(encoder.encode(`\n\n${CITATIONS_MARKER}${JSON.stringify(citations)}`))
      controller.close()
      await saveAssistant(full, citations)
    },
  })

  return new Response(stream, { headers: streamHeaders })
}

const streamHeaders = {
  'Content-Type': 'text/plain; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  'X-Accel-Buffering': 'no',
}
