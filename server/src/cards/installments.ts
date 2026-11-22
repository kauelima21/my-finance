import type { Transaction } from 'pluggy-sdk'
import { displayName } from '../statement/analysis.js'
import type { Month } from './billing.js'

export type InstallmentTransactionInput = Pick<Transaction, 'amount' | 'type' | 'description' | 'creditCardMetadata'>

export type InstallmentPurchase = {
  /** Stable per card: purchase timestamp + number of installments. */
  key: string
  description: string
  purchaseDate: string
  totalInstallments: number
  /** Value of a regular installment (the first one may differ by a cent). */
  installmentAmount: number
  paidCount: number
  remainingCount: number
  paidAmount: number
  remainingAmount: number
  totalAmount: number
  /** Bill month (`YYYY-MM`) of the next and of the last remaining installment. */
  nextMonth: Month | null
  lastMonth: Month | null
}

const round = (value: number) => Math.round(value * 100) / 100

/** Card feeds append the installment to the merchant ("LOJA X 03/12", "LOJA X PARC 03/12"); drop it. */
const INSTALLMENT_SUFFIX = /\s*(-\s*)?(parc(ela)?\.?\s*)?\d{1,2}\s*(\/|de)\s*\d{1,2}\s*$/i

export function cleanInstallmentDescription(description: string): string {
  return displayName(description.replace(INSTALLMENT_SUFFIX, '').trim() || description.trim())
}

type Seen = { amount: number; billed: boolean; month: Month | null; description: string }

type Group = { total: number; purchaseDate: string; installments: Map<number, Seen> }

/**
 * Some issuers restamp the purchase date on every installment (Itaú does it for the annual fee), splitting one
 * purchase into several groups. Merge groups of the same card with the same installment count, description and
 * regular amount when their installment numbers do not overlap: one is the continuation of the other.
 */
function mergeSplitPurchases(entries: [string, Group][]): [string, Group][] {
  const signature = (group: Group) => {
    const numbers = [...group.installments.keys()].sort((a, b) => a - b)
    const latest = group.installments.get(numbers.at(-1)!)!
    return `${group.total}|${cleanInstallmentDescription(latest.description)}|${Math.round(latest.amount * 100)}`
  }

  const merged: [string, Group][] = []
  for (const entry of entries.sort(([, a], [, b]) => a.purchaseDate.localeCompare(b.purchaseDate))) {
    const [, group] = entry
    const target = merged.find(
      ([, candidate]) =>
        signature(candidate) === signature(group) &&
        [...group.installments.keys()].every((number) => !candidate.installments.has(number)),
    )
    if (!target) {
      merged.push(entry)
      continue
    }
    for (const [number, seen] of group.installments) target[1].installments.set(number, seen)
  }
  return merged
}

/**
 * Groups a card's installment transactions into purchases. Pluggy sends every installment as its own
 * transaction, future ones included (`PENDING`, no `billId`). An installment counts as paid once it is on a
 * closed bill (`billId`); installments older than the fetched window are not in the feed and are assumed
 * paid at the regular installment value. Purchases are grouped by purchase timestamp and installment count,
 * not by amount, because the first installment often carries the rounding cent.
 */
export function groupInstallments(transactions: InstallmentTransactionInput[]): InstallmentPurchase[] {
  const groups = new Map<string, Group>()

  for (const tx of transactions) {
    const meta = tx.creditCardMetadata
    const total = meta?.totalInstallments ?? 1
    const number = meta?.installmentNumber
    if (tx.type !== 'DEBIT' || total < 2 || !number || !meta?.purchaseDate) continue

    const purchaseDate = new Date(meta.purchaseDate).toISOString()
    const key = `${purchaseDate}|${total}`
    const group = groups.get(key) ?? { total, purchaseDate, installments: new Map() }
    group.installments.set(number, {
      amount: Math.abs(tx.amount),
      billed: Boolean(meta.billId),
      month: meta.billForecastDate ?? null,
      description: tx.description,
    })
    groups.set(key, group)
  }

  return mergeSplitPurchases([...groups]).map(([key, { total, purchaseDate, installments }]) => {
    const numbers = [...installments.keys()].sort((a, b) => a - b)
    const latest = installments.get(numbers.at(-1)!)!
    const regular = latest.amount

    let paidAmount = 0
    let remainingAmount = 0
    const remainingMonths: Month[] = []
    for (let number = 1; number <= total; number++) {
      const seen = installments.get(number)
      if (seen && !seen.billed) {
        remainingAmount += seen.amount
        if (seen.month) remainingMonths.push(seen.month)
      } else {
        paidAmount += seen?.amount ?? regular
      }
    }
    remainingMonths.sort()
    const remainingCount = [...installments.values()].filter((seen) => !seen.billed).length

    return {
      key,
      description: cleanInstallmentDescription(latest.description),
      purchaseDate: purchaseDate.slice(0, 10),
      totalInstallments: total,
      installmentAmount: round(regular),
      paidCount: total - remainingCount,
      remainingCount,
      paidAmount: round(paidAmount),
      remainingAmount: round(remainingAmount),
      totalAmount: round(paidAmount + remainingAmount),
      nextMonth: remainingMonths[0] ?? null,
      lastMonth: remainingMonths.at(-1) ?? null,
    }
  })
}
