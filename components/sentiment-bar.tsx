export function SentimentBar({
  positive,
  neutral,
  negative,
}: {
  positive: number
  neutral: number
  negative: number
}) {
  const total = Math.max(1, positive + neutral + negative)
  const pct = (n: number) => Math.round((n / total) * 100)

  return (
    <div>
      <div className="flex h-2.5 w-full overflow-hidden bg-muted">
        <div className="bg-positive" style={{ width: `${(positive / total) * 100}%` }} />
        <div className="bg-muted-foreground/35" style={{ width: `${(neutral / total) * 100}%` }} />
        <div className="bg-critical" style={{ width: `${(negative / total) * 100}%` }} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
        <div>
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 bg-positive" /> Positive
          </span>
          <span className="mt-0.5 block font-mono text-xs text-foreground">
            {positive} · {pct(positive)}%
          </span>
        </div>
        <div>
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 bg-muted-foreground/35" /> Neutral
          </span>
          <span className="mt-0.5 block font-mono text-xs text-foreground">
            {neutral} · {pct(neutral)}%
          </span>
        </div>
        <div>
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 bg-critical" /> Negative
          </span>
          <span className="mt-0.5 block font-mono text-xs text-foreground">
            {negative} · {pct(negative)}%
          </span>
        </div>
      </div>
    </div>
  )
}
