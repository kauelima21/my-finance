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
  listItems: () => request<Item[]>('/items'),
  createItem: (input: { id: string; label?: string }) =>
    request<Item>('/items', { method: 'POST', body: JSON.stringify(input) }),
  renameItem: (id: string, label: string) =>
    request<Item>(`/items/${id}`, { method: 'PATCH', body: JSON.stringify({ label }) }),
  deleteItem: (id: string) => request<void>(`/items/${id}`, { method: 'DELETE' }),
}
