import { useEffect, useRef, useState } from 'react'
import { api, type Summary } from '../api'
import { useConnections } from '../items/connections'

type SummaryState = {
  /** Month being shown; `null` until the API picks the default one. */
  month: string | null
  summary: Summary | null
  error: string | null
}

type SummaryActions = { goToMonth: (month: string) => void }

/**
 * Card bills for the selected month. Starts at the API's default month (the one with something left to pay)
 * and reloads whenever the connections change, since they define which cards count.
 */
export function useSummary(): { state: SummaryState; actions: SummaryActions } {
  const {
    state: { items },
  } = useConnections()
  const connectionsKey = items?.map((item) => `${item.id}:${item.label}`).join('|') ?? null

  const [month, setMonth] = useState<string | null>(null)
  const [result, setResult] = useState<{ key: string; summary: Summary | null; error: string | null }>()
  const loadedKey = useRef<string | null>(null)

  const requestKey = `${month ?? 'default'}|${connectionsKey}`

  useEffect(() => {
    if (connectionsKey === null || loadedKey.current === requestKey) return
    let stale = false
    api
      .summary(month ?? undefined)
      .then((summary) => {
        if (stale) return
        // The default request resolves to a concrete month; key the result by it to avoid refetching.
        const key = `${summary.month}|${connectionsKey}`
        loadedKey.current = key
        setResult({ key, summary, error: null })
        if (month === null) setMonth(summary.month)
      })
      .catch((err: unknown) => {
        if (!stale) setResult({ key: requestKey, summary: null, error: err instanceof Error ? err.message : String(err) })
      })
    return () => {
      stale = true
    }
  }, [connectionsKey, month, requestKey])

  const current = result?.key === requestKey ? result : null
  return {
    state: { month, summary: current?.summary ?? null, error: current?.error ?? null },
    actions: { goToMonth: setMonth },
  }
}
