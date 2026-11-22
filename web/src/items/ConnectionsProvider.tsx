import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, type Item } from '../api'
import { ConnectionsContext } from './connections'

const byLabel = (a: Item, b: Item) => a.label.localeCompare(b.label, 'pt-BR')
const message = (err: unknown) => (err instanceof Error ? err.message : String(err))

/** Owns the list of Pluggy connections so every panel that depends on it (summary included) stays in sync. */
export function ConnectionsProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .listItems()
      .then(setItems)
      .catch((err: unknown) => setError(message(err)))
  }, [])

  const save = useCallback((item: Item) => {
    setItems((current) => [...(current ?? []).filter((i) => i.id !== item.id), item].sort(byLabel))
  }, [])

  const remove = useCallback(async (item: Item) => {
    try {
      await api.deleteItem(item.id)
      setItems((current) => (current ?? []).filter((i) => i.id !== item.id))
    } catch (err) {
      setError(message(err))
    }
  }, [])

  const dismissError = useCallback(() => setError(null), [])

  const value = useMemo(
    () => ({ state: { items, error }, actions: { save, remove, dismissError } }),
    [items, error, save, remove, dismissError],
  )

  return <ConnectionsContext value={value}>{children}</ConnectionsContext>
}
