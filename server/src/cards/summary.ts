import type { Account } from 'pluggy-sdk'
import { listItems, type Item } from '../items/repository.js'
import { pluggy } from '../pluggy.js'
import {
  addMonths,
  cardBillForMonth,
  monthOf,
  monthRange,
  type BillInput,
  type CardBill,
  type Month,
  type TransactionInput,
} from './billing.js'

export type CardSummary = CardBill & {
  accountId: string
  itemId: string
  itemLabel: string
  name: string
  number: string | null
  brand: string | null
}

export type Summary = {
  month: Month
  total: number
  pending: number
  cards: CardSummary[]
  /** Connections that failed to load; their cards are missing from the totals. */
  errors: { itemId: string; itemLabel: string; message: string }[]
}

type LoadedCard = {
  item: Item
  account: Account
  bills: BillInput[]
  transactions: TransactionInput[]
}

// Transactions land in a bill up to ~2 months before its due date (cycle start + closing lag).
const CYCLE_LOOKBACK_MONTHS = 2

async function loadItemCards(item: Item, firstMonth: Month, lastMonth: Month): Promise<LoadedCard[]> {
  const accounts = await pluggy.fetchAccounts(item.id, 'CREDIT')
  const dateFrom = monthRange(addMonths(firstMonth, -CYCLE_LOOKBACK_MONTHS)).from
  const dateTo = monthRange(lastMonth).to

  return Promise.all(
    accounts.results.map(async (account) => {
      const [bills, transactions] = await Promise.all([
        pluggy.fetchCreditCardBills(account.id),
        pluggy.fetchAllTransactions(account.id, { dateFrom, dateTo }),
      ])
      return { item, account, bills: bills.results, transactions }
    }),
  )
}

async function loadCards(firstMonth: Month, lastMonth: Month) {
  const items = listItems()
  const results = await Promise.allSettled(items.map((item) => loadItemCards(item, firstMonth, lastMonth)))

  const cards: LoadedCard[] = []
  const errors: Summary['errors'] = []
  results.forEach((result, index) => {
    const item = items[index]!
    if (result.status === 'fulfilled') {
      cards.push(...result.value)
    } else {
      console.error(`Falha ao carregar cartões de ${item.label}:`, result.reason)
      errors.push({ itemId: item.id, itemLabel: item.label, message: 'Não foi possível carregar os cartões desta conexão' })
    }
  })
  return { cards, errors }
}

function summarize(cards: LoadedCard[], errors: Summary['errors'], month: Month): Summary {
  const summaries = cards
    .map(({ item, account, bills, transactions }): CardSummary => ({
      accountId: account.id,
      itemId: item.id,
      itemLabel: item.label,
      name: account.name,
      number: account.number || null,
      brand: account.creditData?.brand ?? null,
      ...cardBillForMonth(bills, transactions, month),
    }))
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || b.amount - a.amount)

  const total = summaries.reduce((sum, card) => sum + card.amount, 0)
  const pending = summaries.reduce((sum, card) => sum + Math.max(card.amount - card.paidAmount, 0), 0)
  return {
    month,
    total: Math.round(total * 100) / 100,
    pending: Math.round(pending * 100) / 100,
    cards: summaries,
    errors,
  }
}

/**
 * Card bills for `month`. Without a month, uses the current one while it still has something to pay,
 * otherwise jumps to the next month (once every bill due this month is paid, the next one is what matters).
 */
export async function buildSummary(month?: Month): Promise<Summary> {
  if (month) {
    const { cards, errors } = await loadCards(month, month)
    return summarize(cards, errors, month)
  }

  const current = monthOf(new Date())
  const next = addMonths(current, 1)
  const { cards, errors } = await loadCards(current, next)
  const currentSummary = summarize(cards, errors, current)
  return currentSummary.pending > 0 ? currentSummary : summarize(cards, errors, next)
}
