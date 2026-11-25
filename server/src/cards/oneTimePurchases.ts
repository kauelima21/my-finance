import type { Transaction } from 'pluggy-sdk'
import { displayName } from '../statement/analysis.js'
import type { Month } from './billing.js'

export type OneTimeTransactionInput = Pick<Transaction, 'id' | 'amount' | 'type' | 'description' | 'date' | 'category' | 'creditCardMetadata'>

export type OneTimePurchase = {
  id: string
  description: string
  /** Purchase day (`YYYY-MM-DD`). */
  date: string
  amount: number
  category: string | null
}

const round = (value: number) => Math.round(value * 100) / 100

/**
 * Card purchases paid in full (no installments) that land on the bill due in `month`. Pluggy stamps every card
 * transaction with `billForecastDate`, closed bills included, so the bill month comes from it. Credits (bill
 * payments, refunds) are left out: this lists what was bought.
 */
export function oneTimePurchases(transactions: OneTimeTransactionInput[], month: Month): OneTimePurchase[] {
  return transactions
    .filter((tx) => tx.type === 'DEBIT')
    .filter((tx) => (tx.creditCardMetadata?.totalInstallments ?? 1) < 2)
    .filter((tx) => tx.creditCardMetadata?.billForecastDate === month)
    .map((tx) => ({
      id: tx.id,
      description: displayName(tx.description.trim()),
      date: new Date(tx.creditCardMetadata?.purchaseDate ?? tx.date).toISOString().slice(0, 10),
      amount: round(Math.abs(tx.amount)),
      category: tx.category ?? null,
    }))
    .sort((a, b) => b.date.localeCompare(a.date) || b.amount - a.amount)
}
