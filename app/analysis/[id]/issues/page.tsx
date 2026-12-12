import { redirect } from 'next/navigation'

import { IssuesList } from '@/components/issues-list'
import { getAnalysisHeader, getIssues, getRecommendations } from '@/lib/data'

export const dynamic = 'force-dynamic'

export default async function IssuesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const header = await getAnalysisHeader(id)
  if (!header) redirect('/')
  if (header.analysis.status !== 'ready') redirect(`/analysis/${id}`)

  const [issues, recommendations] = await Promise.all([getIssues(id), getRecommendations(id)])

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-heading text-lg font-semibold">Issues</h2>
        <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
          Recurring complaints grouped from the reviews, ranked by impact. Open one to see the
          evidence and the drafted replies.
        </p>
      </div>
      <IssuesList analysisId={id} issues={issues} recommendations={recommendations} />
    </div>
  )
}
