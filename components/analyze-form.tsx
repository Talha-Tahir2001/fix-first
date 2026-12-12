'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { IconLoader2, IconArrowRight } from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const CATEGORIES = ['restaurant', 'clinic', 'salon', 'retail', 'other']

export function AnalyzeForm() {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setError(null)
    setFieldErrors({})

    const form = new FormData(event.currentTarget)
    const sourceUrls = String(form.get('sourceUrls') ?? '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)

    const payload = {
      businessName: String(form.get('businessName') ?? '').trim(),
      city: String(form.get('city') ?? '').trim() || 'Lahore',
      category: String(form.get('category') ?? '') || undefined,
      website: String(form.get('website') ?? '').trim() || undefined,
      sourceUrls: sourceUrls.length ? sourceUrls : undefined,
    }

    setPending(true)
    try {
      const res = await fetch('/api/analyses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Could not start the analysis.')
        setFieldErrors(data.fields ?? {})
        setPending(false)
        return
      }
      router.push(`/analysis/${data.analysisId}`)
    } catch {
      setError('Network error. Check your connection and retry.')
      setPending(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor="businessName">Business name</Label>
          <Input
            id="businessName"
            name="businessName"
            required
            minLength={2}
            maxLength={120}
            placeholder="e.g. Butt Karahi"
            aria-invalid={Boolean(fieldErrors.businessName)}
          />
          {fieldErrors.businessName?.map((e) => (
            <p key={e} className="text-xs text-critical">
              {e}
            </p>
          ))}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="city">City</Label>
          <Input id="city" name="city" defaultValue="Lahore" required minLength={2} maxLength={80} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="category">Category</Label>
          <select
            id="category"
            name="category"
            defaultValue="restaurant"
            className="h-8 w-full min-w-0 border border-input bg-transparent px-2.5 text-xs outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c[0].toUpperCase() + c.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor="website">
            Website <span className="text-muted-foreground">(optional)</span>
          </Label>
          <Input id="website" name="website" type="url" placeholder="https://buttkarahi.com" />
          {fieldErrors.website?.map((e) => (
            <p key={e} className="text-xs text-critical">
              {e}
            </p>
          ))}
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor="sourceUrls">
            Review links <span className="text-muted-foreground">(optional, one per line)</span>
          </Label>
          <Textarea
            id="sourceUrls"
            name="sourceUrls"
            rows={2}
            placeholder={'https://maps.google.com/...\nhttps://foodpanda.pk/...'}
          />
          {fieldErrors.sourceUrls?.map((e) => (
            <p key={e} className="text-xs text-critical">
              {e}
            </p>
          ))}
        </div>
      </div>

      {error ? (
        <p role="alert" className="border border-critical/30 bg-critical-soft/40 px-3 py-2 text-xs text-critical">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-4 pt-1">
        <Button type="submit" size="lg" disabled={pending} className="min-w-32">
          {pending ? (
            <>
              <IconLoader2 className="animate-spin" />
              Starting…
            </>
          ) : (
            <>
              Analyze
              <IconArrowRight />
            </>
          )}
        </Button>
        <a
          href="/api/demo"
          className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Try the demo →
        </a>
      </div>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        One analysis uses at most 2 searches, 1 site map, and 8 page reads. Pages are cached for
        24 hours.
      </p>
    </form>
  )
}
