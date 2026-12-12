import { redirect } from 'next/navigation'

import { AskChat } from '@/components/ask-chat'
import { getAnalysisHeader, getChat } from '@/lib/data'

export const dynamic = 'force-dynamic'

export default async function AskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const header = await getAnalysisHeader(id)
  if (!header) redirect('/')
  if (header.analysis.status !== 'ready') redirect(`/analysis/${id}`)

  const chat = await getChat(id)

  return (
    <AskChat
      analysisId={id}
      businessName={header.business?.name ?? 'this business'}
      initialMessages={chat
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => ({
          id: m.id,
          role: m.role as 'user' | 'assistant',
          content: m.content,
          citations: (m.citations as never) ?? null,
        }))}
    />
  )
}
