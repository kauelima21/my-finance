import type { Installment } from '../api'
import { currentMonth, shiftMonth } from '../format'
import type { FilterOption } from '../ui/FilterMenu'

/** Every filter keeps its state in the URL under these keys; the first option of each list means "no filter". */
export const FILTER_KEYS = { card: 'cartao', remaining: 'faltam', total: 'valor', ends: 'termina', sort: 'ordem' } as const

type Filters = { [K in keyof typeof FILTER_KEYS]: string }

const ANY = 'todos'

export const remainingOptions: FilterOption[] = [
  { value: ANY, label: 'Qualquer' },
  { value: 'ultima', label: 'Só a última' },
  { value: 'ate3', label: 'Até 3' },
  { value: '4a6', label: '4 a 6' },
  { value: 'mais6', label: 'Mais de 6' },
]

export const totalOptions: FilterOption[] = [
  { value: ANY, label: 'Qualquer' },
  { value: 'ate500', label: 'Até R$ 500' },
  { value: '500a2000', label: 'R$ 500 a R$ 2.000' },
  { value: 'acima2000', label: 'Acima de R$ 2.000' },
]

export const endsOptions: FilterOption[] = [
  { value: ANY, label: 'Qualquer' },
  { value: 'esteano', label: 'Até o fim do ano' },
  { value: '6meses', label: 'Nos próximos 6 meses' },
  { value: 'depois', label: 'Depois de 6 meses' },
]

export const sortOptions: FilterOption[] = [
  { value: 'falta', label: 'Falta pagar' },
  { value: 'total', label: 'Valor total' },
  { value: 'termina', label: 'Termina antes' },
  { value: 'recentes', label: 'Compra mais recente' },
]

export function cardOptions(purchases: Installment[]): FilterOption[] {
  const cards = new Map<string, string>()
  for (const purchase of purchases) {
    const suffix = purchase.cardNumber ? ` ••${purchase.cardNumber}` : ''
    cards.set(purchase.accountId, `${purchase.itemLabel}${suffix}`)
  }
  return [
    { value: ANY, label: 'Todos' },
    ...[...cards].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, 'pt-BR')),
  ]
}

const valid = (options: FilterOption[], value: string | null) =>
  options.some((option) => option.value === value) ? value! : options[0]!.value

export function readFilters(query: URLSearchParams, cards: FilterOption[]): Filters {
  return {
    card: valid(cards, query.get(FILTER_KEYS.card)),
    remaining: valid(remainingOptions, query.get(FILTER_KEYS.remaining)),
    total: valid(totalOptions, query.get(FILTER_KEYS.total)),
    ends: valid(endsOptions, query.get(FILTER_KEYS.ends)),
    sort: valid(sortOptions, query.get(FILTER_KEYS.sort)),
  }
}

export const hasActiveFilters = (filters: Filters) =>
  filters.card !== ANY || filters.remaining !== ANY || filters.total !== ANY || filters.ends !== ANY

const matchesRemaining = (count: number, filter: string) =>
  filter === 'ultima' ? count === 1 : filter === 'ate3' ? count <= 3 : filter === '4a6' ? count >= 4 && count <= 6 : filter === 'mais6' ? count > 6 : true

const matchesTotal = (amount: number, filter: string) =>
  filter === 'ate500' ? amount <= 500 : filter === '500a2000' ? amount > 500 && amount <= 2000 : filter === 'acima2000' ? amount > 2000 : true

function matchesEnds(lastMonth: string | null, filter: string, today: string) {
  if (filter === ANY) return true
  if (!lastMonth) return false
  const yearEnd = `${today.slice(0, 4)}-12`
  const sixMonths = shiftMonth(today, 6)
  if (filter === 'esteano') return lastMonth <= yearEnd
  if (filter === '6meses') return lastMonth <= sixMonths
  return lastMonth > sixMonths
}

const comparators: Record<string, (a: Installment, b: Installment) => number> = {
  falta: (a, b) => b.remainingAmount - a.remainingAmount,
  total: (a, b) => b.totalAmount - a.totalAmount,
  termina: (a, b) => (a.lastMonth ?? '9999').localeCompare(b.lastMonth ?? '9999') || b.remainingAmount - a.remainingAmount,
  recentes: (a, b) => b.purchaseDate.localeCompare(a.purchaseDate),
}

export function applyFilters(purchases: Installment[], filters: Filters, today = currentMonth()): Installment[] {
  return purchases
    .filter((purchase) => filters.card === ANY || purchase.accountId === filters.card)
    .filter((purchase) => matchesRemaining(purchase.remainingCount, filters.remaining))
    .filter((purchase) => matchesTotal(purchase.totalAmount, filters.total))
    .filter((purchase) => matchesEnds(purchase.lastMonth, filters.ends, today))
    .sort(comparators[filters.sort] ?? comparators.falta)
}

/** Totals of the visible purchases, so the summary always agrees with the list below it. */
export function summarize(purchases: Installment[]) {
  const round = (value: number) => Math.round(value * 100) / 100
  const nextMonth = purchases
    .map((purchase) => purchase.nextMonth)
    .filter((month): month is string => month !== null)
    .sort()[0] ?? null
  return {
    remaining: round(purchases.reduce((sum, p) => sum + p.remainingAmount, 0)),
    paid: round(purchases.reduce((sum, p) => sum + p.paidAmount, 0)),
    nextMonth,
    nextMonthAmount: round(
      purchases.filter((p) => p.nextMonth === nextMonth).reduce((sum, p) => sum + p.installmentAmount, 0),
    ),
  }
}
