'use client'

import { useState } from 'react'
import { IconCheck, IconCopy, IconLoader2 } from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

const TONES = ['professional', 'warm', 'brief'] as const
type Tone = (typeof TONES)[number]

export function ReplyDrafts({
  issueId,
  initial,
}: {
  issueId: string
  initial: { tone: string; content: string }[]
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>(
    Object.fromEntries(initial.map((d) => [d.tone, d.content])),
  )
  const [tone, setTone] = useState<Tone>('professional')
  const [content, setContent] = useState(drafts.professional ?? '')
  const [pending, setPending] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function selectTone(next: Tone) {
    setTone(next)
    setError(null)
    if (drafts[next]) {
      setContent(drafts[next])
      return
    }
    setPending(true)
    setContent('')
    try {
      const res = await fetch(`/api/issues/${issueId}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tone: next }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Could not draft a reply.')
      const map = Object.fromEntries(
        (data.drafts as { tone: string; content: string }[]).map((d) => [d.tone, d.content]),
      )
      setDrafts(map)
      setContent(map[next] ?? data.content ?? '')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not draft a reply.')
    } finally {
      setPending(false)
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div className="border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-1">
          {TONES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => selectTone(t)}
              className={`px-2 py-1 text-[11px] font-medium capitalize transition-colors ${
                tone === t
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <Button size="sm" variant="outline" onClick={copy} disabled={!content}>
          {copied ? <IconCheck /> : <IconCopy />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <div className="p-4">
        {pending ? (
          <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
            <IconLoader2 className="size-3.5 animate-spin" /> Drafting a {tone} reply…
          </div>
        ) : (
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={5}
            aria-label="Reply draft"
            placeholder="No reply drafted yet. Pick a tone to generate one."
          />
        )}
        {error ? <p className="mt-2 text-xs text-critical">{error}</p> : null}
        <p className="mt-2 text-[10px] text-muted-foreground">
          Editable before copying. FixFirst never posts replies for you.
        </p>
      </div>
    </div>
  )
}
