import { redirect } from 'next/navigation'

import { ReviewsExplorer } from '@/components/reviews-explorer'
import { getAnalysisHeader, getIssues, getReviewIssueTags, getReviews } from '@/lib/data'

export const dynamic = 'force-dynamic'

export default async function ReviewsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const header = await getAnalysisHeader(id)
  if (!header) redirect('/')
  if (header.analysis.status !== 'ready') redirect(`/analysis/${id}`)

  const [reviews, tags, issues] = await Promise.all([
    getReviews(id),
    getReviewIssueTags(id),
    getIssues(id),
  ])

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-heading text-lg font-semibold">Reviews</h2>
        <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
          Everything the agent read, with the original source link. Filter by sentiment, source, or
          the issue it supports.
        </p>
      </div>
      <ReviewsExplorer
        reviews={reviews.map((r) => ({
          id: r.id,
          author: r.author,
          rating: r.rating,
          text: r.text,
          sentiment: r.sentiment,
          sourceUrl: r.sourceUrl,
          reviewDate: r.reviewDate,
        }))}
        tags={Object.fromEntries(tags)}
        issues={issues.map((i) => ({ id: i.id, label: i.label }))}
      />
    </div>
  )
}
