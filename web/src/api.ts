export type Health = {
  status: 'ok' | 'degraded'
  database: 'ok' | 'error'
  pluggy: 'ok' | 'error'
}

export type Item = {
  id: string
  label: string
  connectorName: string
  status: string
  lastUpdatedAt: string | null
  createdAt: string
}

export type BillStatus = 'paid' | 'due' | 'open'

export type CardSummary = {
  accountId: string
  itemId: string
  itemLabel: string
  name: string
  number: string | null
  brand: string | null
  status: BillStatus
  amount: number
  paidAmount: number
  minimumPayment: number | null
  dueDate: string | null
  dueDateEstimated: boolean
}

export type Summary = {
  month: string
  total: number
  pending: number
  cards: CardSummary[]
  errors: { itemId: string; itemLabel: string; message: string }[]
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: init?.body ? { 'content-type': 'application/json', ...init.headers } : init?.headers,
  })
  if (res.status === 204) return undefined as T
  const body: unknown = await res.json().catch(() => null)
  if (!res.ok) {
    const message = (body as { error?: string } | null)?.error ?? `Erro ${res.status}`
    throw new Error(message)
  }
  return body as T
}

export const api = {
  health: () => request<Health>('/health'),
  summary: (month?: string) => request<Summary>(month ? `/summary?month=${month}` : '/summary'),
  listItems: () => request<Item[]>('/items'),
  createItem: (input: { id: string; label?: string }) =>
    request<Item>('/items', { method: 'POST', body: JSON.stringify(input) }),
  renameItem: (id: string, label: string) =>
    request<Item>(`/items/${id}`, { method: 'PATCH', body: JSON.stringify({ label }) }),
  deleteItem: (id: string) => request<void>(`/items/${id}`, { method: 'DELETE' }),
}
