'use client'

import { useEffect, useRef, useState } from 'react'
import { IconArrowUp, IconLoader2, IconSparkles, IconSquare } from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface Citation {
  n: number
  sourceUrl: string
  author?: string | null
  snippet?: string
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  citations?: Citation[] | null
}

const MARKER = '\u0000CITATIONS'

const SUGGESTIONS = [
  'What should I fix first?',
  'Do people mention parking?',
  'What do customers complain about most?',
  'What are people happy with?',
]

export function AskChat({
  analysisId,
  businessName,
  initialMessages,
}: {
  analysisId: string
  businessName: string
  initialMessages: Message[]
}) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const idRef = useRef(0)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  async function send(question: string) {
    const q = question.trim()
    if (!q || pending) return
    setError(null)
    setInput('')
    setPending(true)

    const n = ++idRef.current
    const userId = `local-user-${n}`
    const assistantId = `local-ai-${n}`
    setMessages((prev) => [
      ...prev,
      { id: userId, role: 'user', content: q },
      { id: assistantId, role: 'assistant', content: '' },
    ])

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const res = await fetch(`/api/analyses/${analysisId}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
        signal: controller.signal,
      })

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error ?? 'Could not ask that question.')
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })

        let text = buffer
        let citations: Citation[] | undefined
        const markerAt = buffer.indexOf(MARKER)
        if (markerAt !== -1) {
          text = buffer.slice(0, markerAt)
          const json = buffer.slice(markerAt + MARKER.length).trim()
          try {
            citations = json ? (JSON.parse(json) as Citation[]) : []
          } catch {
            citations = []
          }
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: text, citations: citations ?? m.citations } : m,
          ),
        )
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setError(err instanceof Error ? err.message : 'Something went wrong.')
      }
    } finally {
      setPending(false)
      abortRef.current = null
    }
  }

  return (
    <div className="mx-auto flex h-[calc(100svh-220px)] max-h-[720px] min-h-96 w-full max-w-2xl flex-col border border-border bg-card">
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <div className="flex size-10 items-center justify-center bg-primary/10 text-primary">
              <IconSparkles className="size-5" />
            </div>
            <div>
              <p className="text-sm font-medium">Ask about {businessName}</p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                Answers come only from the reviews collected in this analysis, with sources.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="border border-border bg-background px-2.5 py-1 text-[11px] text-muted-foreground hover:border-primary/40 hover:text-foreground"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ul className="flex flex-col gap-4">
            {messages.map((m) =>
              m.role === 'user' ? (
                <li key={m.id} className="ml-auto max-w-[85%] bg-primary px-3 py-2 text-xs leading-relaxed text-primary-foreground">
                  {m.content}
                </li>
              ) : (
                <li key={m.id} className="max-w-[92%]">
                  <div className="border border-border bg-background px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap">
                    {m.content || (
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <IconLoader2 className="size-3 animate-spin" /> Thinking…
                      </span>
                    )}
                  </div>
                  {m.citations && m.citations.length > 0 ? (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {m.citations.map((c) => (
                        <a
                          key={c.n}
                          href={c.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          title={c.snippet}
                          className="border border-border bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground hover:border-primary/40 hover:text-primary"
                        >
                          [{c.n}] {new URL(c.sourceUrl).hostname.replace(/^www\./, '')}
                        </a>
                      ))}
                    </div>
                  ) : null}
                </li>
              ),
            )}
          </ul>
        )}
      </div>

      {error ? <p className="px-4 pb-2 text-[11px] text-critical">{error}</p> : null}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          send(input)
        }}
        className="flex gap-2 border-t border-border p-3"
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask anything about ${businessName}…`}
          aria-label="Ask a question"
          disabled={pending}
          className="flex-1"
        />
        {pending ? (
          <Button type="button" variant="outline" onClick={() => abortRef.current?.abort()}>
            <IconSquare /> Stop
          </Button>
        ) : (
          <Button type="submit" disabled={!input.trim()}>
            <IconArrowUp /> Send
          </Button>
        )}
      </form>
    </div>
  )
}
