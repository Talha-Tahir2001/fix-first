'use client'

import { useTheme } from 'next-themes'
import { IconMoon, IconSun } from '@tabler/icons-react'

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <button
      type="button"
      aria-label="Toggle light or dark theme"
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
      className="flex size-7 items-center justify-center border border-border bg-card text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
    >
      <IconMoon className="size-3.5 dark:hidden" />
      <IconSun className="hidden size-3.5 dark:block" />
    </button>
  )
}
