export function Stars({ rating }: { rating: number | null | undefined }) {
  if (!rating) return <span className="text-[10px] text-muted-foreground">No rating</span>
  const filled = Math.round(rating)
  return (
    <span className="text-[10px] tracking-tight text-warning" aria-label={`${rating} of 5 stars`}>
      {'★'.repeat(filled)}
      <span className="text-muted-foreground/40">{'☆'.repeat(5 - filled)}</span>
    </span>
  )
}
