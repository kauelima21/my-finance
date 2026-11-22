import type { CreditCardBills, Transaction } from 'pluggy-sdk'

/** Calendar month in `YYYY-MM` form. Bills belong to the month of their due date. */
export type Month = string

export type BillStatus =
  /** Closed bill fully paid. */
  | 'paid'
  /** Closed bill with an outstanding balance. */
  | 'due'
  /** Bill not closed yet: amount is a forecast that may still grow. */
  | 'open'

export type CardBill = {
  status: BillStatus
  amount: number
  paidAmount: number
  minimumPayment: number | null
  dueDate: string | null
  dueDateEstimated: boolean
}

export type BillInput = Pick<CreditCardBills, 'id' | 'dueDate' | 'totalAmount' | 'minimumPaymentAmount' | 'payments'>
export type TransactionInput = Pick<
  Transaction,
  'amount' | 'type' | 'description' | 'category' | 'operationType' | 'creditCardMetadata'
>

const CENT = 0.005
const round = (value: number) => Math.round(value * 100) / 100

export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/

export function monthOf(date: Date): Month {
  return date.toISOString().slice(0, 7)
}

export function addMonths(month: Month, delta: number): Month {
  const [year, m] = month.split('-').map(Number) as [number, number]
  const date = new Date(Date.UTC(year, m - 1 + delta, 1))
  return monthOf(date)
}

/** First and last day (`YYYY-MM-DD`) of a month. */
export function monthRange(month: Month): { from: string; to: string } {
  const [year, m] = month.split('-').map(Number) as [number, number]
  const last = new Date(Date.UTC(year, m, 0)).getUTCDate()
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, '0')}` }
}

/**
 * Payment of a previous bill. It shows up as a credit inside the next cycle and must not reduce it.
 * Connectors disagree on how they flag it (Itaú sends "PAGAMENTO COM SALDO" as a transfer).
 */
export function isBillPayment(tx: TransactionInput): boolean {
  if (tx.type !== 'CREDIT') return false
  return (
    tx.operationType === 'PAGAMENTO_FATURA' ||
    tx.category === 'Credit card payment' ||
    /^pagamento\b/i.test(tx.description.trim())
  )
}

/** Same day of month as the reference due date, clamped to the target month's length. */
function estimateDueDate(reference: Date, month: Month): string {
  const { to } = monthRange(month)
  const lastDay = Number(to.slice(8))
  const day = Math.min(reference.getUTCDate(), lastDay)
  return `${month}-${String(day).padStart(2, '0')}`
}

/**
 * What a card charges in `month`: the closed bill due that month when there is one,
 * otherwise a forecast from transactions Pluggy assigns to that month's bill.
 */
export function cardBillForMonth(bills: BillInput[], transactions: TransactionInput[], month: Month): CardBill {
  const closed = bills.find((bill) => monthOf(bill.dueDate) === month)
  if (closed) {
    const paidAmount = round(closed.payments.reduce((sum, p) => sum + p.amount, 0))
    return {
      status: paidAmount + CENT >= closed.totalAmount ? 'paid' : 'due',
      amount: round(closed.totalAmount),
      paidAmount,
      minimumPayment: closed.minimumPaymentAmount === null ? null : round(closed.minimumPaymentAmount),
      dueDate: closed.dueDate.toISOString().slice(0, 10),
      dueDateEstimated: false,
    }
  }

  const amount = transactions
    .filter((tx) => !tx.creditCardMetadata?.billId && tx.creditCardMetadata?.billForecastDate === month)
    .filter((tx) => !isBillPayment(tx))
    .reduce((sum, tx) => sum + tx.amount, 0)

  const latest = [...bills].sort((a, b) => b.dueDate.getTime() - a.dueDate.getTime())[0]
  return {
    status: 'open',
    amount: round(amount),
    paidAmount: 0,
    minimumPayment: null,
    dueDate: latest ? estimateDueDate(latest.dueDate, month) : null,
    dueDateEstimated: true,
  }
}
