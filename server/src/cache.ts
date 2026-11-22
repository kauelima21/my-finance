type Entry = { expiresAt: number; value: Promise<unknown> }

const entries = new Map<string, Entry>()

/**
 * Memoizes an async call for `ttlMs`. Concurrent callers share the same in-flight promise; failures are
 * not cached. In-memory only: it exists to avoid re-hitting Pluggy while the user flips months/accounts.
 */
export function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const now = Date.now()
  const hit = entries.get(key)
  if (hit && hit.expiresAt > now) return hit.value as Promise<T>

  const value = load()
  entries.set(key, { expiresAt: now + ttlMs, value })
  value.catch(() => entries.delete(key))
  return value
}

export function clearCache(prefix = ''): void {
  for (const key of entries.keys()) if (key.startsWith(prefix)) entries.delete(key)
}
