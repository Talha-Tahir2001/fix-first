import { after } from 'next/server'
import db from '@/db'
import { analyses, businesses } from '@/db/schema'
import { newId } from '@/lib/ids'
import { rateLimit } from '@/lib/rate-limit'
import { createAnalysisSchema } from '@/lib/schemas'
import { runAnalysis } from '@/lib/agent/runner'

export const maxDuration = 300

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
  if (!rateLimit(`create:${ip}`, 10)) {
    return Response.json({ error: 'Too many analyses. Wait a minute and retry.' }, { status: 429 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const parsed = createAnalysisSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json(
      { error: 'Invalid input.', fields: parsed.error.flatten().fieldErrors },
      { status: 400 },
    )
  }

  const input = parsed.data
  const businessId = newId('biz')
  const analysisId = newId('ana')

  await db.insert(businesses).values({
    id: businessId,
    name: input.businessName,
    city: input.city,
    category: input.category ?? null,
    website: input.website ?? null,
  })
  await db.insert(analyses).values({
    id: analysisId,
    businessId,
    status: 'queued',
    input,
  })

  after(() => runAnalysis(analysisId))

  return Response.json({ analysisId }, { status: 201 })
}
