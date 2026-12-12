import Link from 'next/link'
import { IconSearchOff } from '@tabler/icons-react'

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="flex size-10 items-center justify-center border border-border bg-card text-muted-foreground">
        <IconSearchOff className="size-5" />
      </div>
      <div>
        <h1 className="font-heading text-lg font-semibold">Nothing here</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          This page or analysis does not exist, or the link is incomplete.
        </p>
      </div>
      <Link
        href="/"
        className="border border-border bg-card px-3 py-1.5 text-xs font-medium hover:border-primary/40 hover:text-primary"
      >
        Back to FixFirst
      </Link>
    </div>
  )
}
