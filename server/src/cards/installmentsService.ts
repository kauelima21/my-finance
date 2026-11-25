import { cached } from '../cache.js'
import { listItems } from '../items/repository.js'
import { pluggy } from '../pluggy.js'
import { addMonths, type Month, monthOf, monthRange } from './billing.js'
import { groupInstallments, type InstallmentPurchase } from './installments.js'
import { oneTimePurchases, type OneTimePurchase } from './oneTimePurchases.js'

const TTL = 10 * 60 * 1000

export type CardInstallment = InstallmentPurchase & {
  accountId: string
  itemLabel: string
  cardName: string
  cardNumber: string | null
}

export type ActiveInstallments = {
  purchases: CardInstallment[]
  totals: { remaining: number; paid: number; nextMonth: number }
  errors: { itemId: string; itemLabel: string; message: string }[]
}

const round = (value: number) => Math.round(value * 100) / 100

/**
 * Credit card purchases that still have installments to come, across every registered card. Remaining
 * installments are always in the feed (they are future or on the open bill), so two months of history is
 * enough; older paid installments are inferred from the installment count.
 */
export async function getActiveInstallments(): Promise<ActiveInstallments> {
  const items = listItems()
  const dateFrom = monthRange(addMonths(monthOf(new Date()), -2)).from

  const perItem = await Promise.allSettled(
    items.map(async (item) => {
      const accounts = await cached(`credit-accounts:${item.id}`, TTL, () => pluggy.fetchAccounts(item.id, 'CREDIT'))
      return Promise.all(
        accounts.results.map(async (account) => {
          const transactions = await cached(`installment-tx:${account.id}:${dateFrom}`, TTL, () =>
            pluggy.fetchAllTransactions(account.id, { dateFrom }),
          )
          return groupInstallments(transactions).map(
            (purchase): CardInstallment => ({
              ...purchase,
              accountId: account.id,
              itemLabel: item.label,
              cardName: account.name,
              cardNumber: account.number || null,
            }),
          )
        }),
      )
    }),
  )

  const purchases: CardInstallment[] = []
  const errors: ActiveInstallments['errors'] = []
  perItem.forEach((result, index) => {
    const item = items[index]!
    if (result.status === 'fulfilled') purchases.push(...result.value.flat())
    else {
      console.error(`Falha ao carregar parcelamentos de ${item.label}:`, result.reason)
      errors.push({ itemId: item.id, itemLabel: item.label, message: 'Não foi possível carregar os cartões desta conexão' })
    }
  })

  const active = purchases
    .filter((purchase) => purchase.remainingCount > 0)
    .sort((a, b) => b.remainingAmount - a.remainingAmount)

  const firstMonth = active.map((purchase) => purchase.nextMonth).filter(Boolean).sort()[0]
  return {
    purchases: active,
    totals: {
      remaining: round(active.reduce((sum, purchase) => sum + purchase.remainingAmount, 0)),
      paid: round(active.reduce((sum, purchase) => sum + purchase.paidAmount, 0)),
      // What installments alone add to the nearest bill month that still has some.
      nextMonth: round(
        active.filter((purchase) => purchase.nextMonth === firstMonth).reduce((sum, p) => sum + p.installmentAmount, 0),
      ),
    },
    errors,
  }
}

export type CardOneTimePurchase = OneTimePurchase & {
  accountId: string
  itemLabel: string
  cardName: string
  cardNumber: string | null
}

export type OneTimePurchases = {
  month: Month
  purchases: CardOneTimePurchase[]
  total: number
  errors: ActiveInstallments['errors']
}

/**
 * Purchases paid in full that land on each card's bill due in `month`. A bill closes about a month before it is
 * due, so the two months before it cover every purchase that can fall on it.
 */
export async function getOneTimePurchases(month: Month): Promise<OneTimePurchases> {
  const items = listItems()
  const dateFrom = monthRange(addMonths(month, -2)).from
  const dateTo = monthRange(month).to

  const perItem = await Promise.allSettled(
    items.map(async (item) => {
      const accounts = await cached(`credit-accounts:${item.id}`, TTL, () => pluggy.fetchAccounts(item.id, 'CREDIT'))
      return Promise.all(
        accounts.results.map(async (account) => {
          const transactions = await cached(`one-time-tx:${account.id}:${dateFrom}:${dateTo}`, TTL, () =>
            pluggy.fetchAllTransactions(account.id, { dateFrom, dateTo }),
          )
          return oneTimePurchases(transactions, month).map(
            (purchase): CardOneTimePurchase => ({
              ...purchase,
              accountId: account.id,
              itemLabel: item.label,
              cardName: account.name,
              cardNumber: account.number || null,
            }),
          )
        }),
      )
    }),
  )

  const purchases: CardOneTimePurchase[] = []
  const errors: OneTimePurchases['errors'] = []
  perItem.forEach((result, index) => {
    const item = items[index]!
    if (result.status === 'fulfilled') purchases.push(...result.value.flat())
    else {
      console.error(`Falha ao carregar compras à vista de ${item.label}:`, result.reason)
      errors.push({ itemId: item.id, itemLabel: item.label, message: 'Não foi possível carregar os cartões desta conexão' })
    }
  })

  purchases.sort((a, b) => b.date.localeCompare(a.date) || b.amount - a.amount)
  return { month, purchases, total: round(purchases.reduce((sum, p) => sum + p.amount, 0)), errors }
}
