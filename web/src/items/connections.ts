import { createContext, use } from 'react'
import type { Item } from '../api'

type ConnectionsState = {
  /** `null` while the first load is in flight. */
  items: Item[] | null
  error: string | null
}

type ConnectionsActions = {
  /** Inserts or replaces an item after the API saved it. */
  save: (item: Item) => void
  remove: (item: Item) => Promise<void>
  dismissError: () => void
}

export type ConnectionsContextValue = { state: ConnectionsState; actions: ConnectionsActions }

export const ConnectionsContext = createContext<ConnectionsContextValue | null>(null)

export function useConnections(): ConnectionsContextValue {
  const context = use(ConnectionsContext)
  if (!context) throw new Error('useConnections precisa estar dentro de <ConnectionsProvider>')
  return context
}
