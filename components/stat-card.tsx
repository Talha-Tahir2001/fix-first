export function StatCard({
  label,
  value,
  hint,
}: {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
}) {
  return (
    <div className="border border-border bg-card px-4 py-3">
      <p className="text-[10px] font-medium tracking-widest text-muted-foreground uppercase">{label}</p>
      <p className="mt-1 font-heading text-2xl leading-none font-semibold tabular-nums">{value}</p>
      {hint ? <p className="mt-1.5 text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  )
}
