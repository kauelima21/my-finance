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

export type LoadFailure = { itemId: string; itemLabel: string; message: string }

export type CheckingAccount = {
  id: string
  itemId: string
  itemLabel: string
  name: string
  number: string | null
  balance: number
}

export type Counterparty = { key: string; name: string; documentType: 'CPF' | 'CNPJ' | null }

export type StatementEntry = {
  id: string
  date: string
  /** `null` when the bank only sent the date. */
  time: string | null
  description: string
  counterparty: Counterparty
  category: string | null
  operationType: string | null
  /** Negative when money left the account. */
  amount: number
}

export type Statement = {
  month: string
  account: CheckingAccount
  totals: { inflow: number; outflow: number; net: number }
  days: { date: string; entries: StatementEntry[] }[]
}

export type Payee = Counterparty & { total: number; count: number; months: string[]; recurring: boolean }

export type TopPayees = { from: string; to: string; payees: Payee[]; errors: LoadFailure[] }

export type Installment = {
  key: string
  accountId: string
  itemLabel: string
  cardName: string
  cardNumber: string | null
  description: string
  purchaseDate: string
  totalInstallments: number
  installmentAmount: number
  paidCount: number
  remainingCount: number
  paidAmount: number
  remainingAmount: number
  totalAmount: number
  nextMonth: string | null
  lastMonth: string | null
}

export type ActiveInstallments = {
  purchases: Installment[]
  totals: { remaining: number; paid: number; nextMonth: number }
  errors: LoadFailure[]
}

export type OneTimePurchase = {
  id: string
  accountId: string
  itemLabel: string
  cardName: string
  cardNumber: string | null
  description: string
  date: string
  amount: number
  category: string | null
}

export type OneTimePurchases = {
  month: string
  purchases: OneTimePurchase[]
  total: number
  errors: LoadFailure[]
}

export type ManualItem = {
  id: number
  label: string
  amount: number
  kind: 'monthly' | 'once'
  month: string
  payeeKey: string | null
  createdAt: string
}

export type Projection = {
  month: string
  total: number
  bills: { total: number; cards: CardSummary[]; errors: LoadFailure[] }
  manual: { total: number; items: ManualItem[] }
}

export type Suggestion = Counterparty & {
  monthly: { month: string; amount: number }[]
  suggestedAmount: number
}

export type Suggestions = { from: string; to: string; suggestions: Suggestion[] }

export type NewManualItem = { label: string; amount: number; kind: ManualItem['kind']; month: string; payeeKey?: string }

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
  accounts: () => request<{ accounts: CheckingAccount[]; errors: LoadFailure[] }>('/accounts'),
  statement: (account: string, month: string) =>
    request<Statement>(`/statement?${new URLSearchParams({ account, month })}`),
  topPayees: (month: string) => request<TopPayees>(`/top-payees?${new URLSearchParams({ month })}`),
  projection: (month: string) => request<Projection>(`/projection?${new URLSearchParams({ month })}`),
  suggestions: () => request<Suggestions>('/suggestions'),
  createManualItem: (input: NewManualItem) =>
    request<ManualItem>('/manual-items', { method: 'POST', body: JSON.stringify(input) }),
  updateManualItem: (id: number, changes: { label?: string; amount?: number }) =>
    request<ManualItem>(`/manual-items/${id}`, { method: 'PATCH', body: JSON.stringify(changes) }),
  deleteManualItem: (id: number) => request<void>(`/manual-items/${id}`, { method: 'DELETE' }),
  dismissSuggestion: (key: string) =>
    request<void>(`/suggestions/${encodeURIComponent(key)}/dismiss`, { method: 'POST' }),
  installments: () => request<ActiveInstallments>('/installments'),
  oneTimePurchases: (month: string) =>
    request<OneTimePurchases>(`/installments/one-time?${new URLSearchParams({ month })}`),
  summary: (month?: string) => request<Summary>(month ? `/summary?month=${month}` : '/summary'),
  listItems: () => request<Item[]>('/items'),
  createItem: (input: { id: string; label?: string }) =>
    request<Item>('/items', { method: 'POST', body: JSON.stringify(input) }),
  renameItem: (id: string, label: string) =>
    request<Item>(`/items/${id}`, { method: 'PATCH', body: JSON.stringify({ label }) }),
  deleteItem: (id: string) => request<void>(`/items/${id}`, { method: 'DELETE' }),
}
