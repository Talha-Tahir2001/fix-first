import 'server-only'

const hits = new Map<string, { count: number; resetAt: number }>()

/** Best-effort in-memory rate limit. Protects credits, not a security boundary. */
export function rateLimit(key: string, limit = 10, windowMs = 60_000): boolean {
  const now = Date.now()
  const entry = hits.get(key)
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }
  if (entry.count >= limit) return false
  entry.count++
  return true
}
