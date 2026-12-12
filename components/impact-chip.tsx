import { impactBand } from '@/lib/impact'

const STYLES = {
  critical: 'bg-critical-soft text-critical border-critical/30',
  warning: 'bg-warning-soft text-warning border-warning/30',
  neutral: 'bg-muted text-muted-foreground border-border',
} as const

export function ImpactChip({ impact, size = 'default' }: { impact: number; size?: 'default' | 'lg' }) {
  const band = impactBand(impact)
  return (
    <span
      title={`Impact score ${impact} of 100`}
      className={`inline-flex shrink-0 items-center justify-center border font-mono font-semibold tabular-nums ${
        STYLES[band]
      } ${size === 'lg' ? 'h-10 min-w-12 px-2 text-base' : 'h-7 min-w-9 px-1.5 text-xs'}`}
    >
      {impact}
    </span>
  )
}
