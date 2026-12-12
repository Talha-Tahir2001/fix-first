import { ensureDemoAnalysis } from '@/lib/demo'

export const maxDuration = 60

export async function GET(request: Request) {
  const analysisId = await ensureDemoAnalysis()
  return Response.redirect(new URL(`/analysis/${analysisId}/dashboard`, request.url), 307)
}
