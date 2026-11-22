import { useEffect, useLayoutEffect, useRef, useState } from 'react'

type ApiState<T> = { data: T | null; error: string | null; loading: boolean }

/**
 * Loads `fetcher()` whenever `key` changes (`null` skips the request). Loading is derived from whether the
 * stored result belongs to the current key, so switching keys never flashes stale data and nothing is
 * set synchronously inside the effect.
 */
export function useApi<T>(key: string | null, fetcher: () => Promise<T>): ApiState<T> {
  const [result, setResult] = useState<{ key: string; data: T | null; error: string | null }>()
  // Callers pass inline closures; keep the latest one without making it an effect dependency.
  const fetcherRef = useRef(fetcher)
  useLayoutEffect(() => {
    fetcherRef.current = fetcher
  })

  useEffect(() => {
    if (key === null) return
    let stale = false
    fetcherRef.current()
      .then((data) => !stale && setResult({ key, data, error: null }))
      .catch((err: unknown) => !stale && setResult({ key, data: null, error: err instanceof Error ? err.message : String(err) }))
    return () => {
      stale = true
    }
  }, [key])

  const current = key !== null && result?.key === key ? result : null
  return { data: current?.data ?? null, error: current?.error ?? null, loading: key !== null && !current }
}
