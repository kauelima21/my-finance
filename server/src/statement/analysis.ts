import type { Transaction } from 'pluggy-sdk'
import type { Month } from '../cards/billing.js'

export type StatementTransactionInput = Pick<
  Transaction,
  'id' | 'date' | 'description' | 'amount' | 'type' | 'category' | 'operationType' | 'paymentData' | 'merchant'
>

export type Counterparty = {
  /** Stable grouping key: the document when there is one, otherwise the normalized name. */
  key: string
  name: string
  documentType: 'CPF' | 'CNPJ' | null
}

export type StatementEntry = {
  id: string
  date: string
  /** `HH:mm` in Brazil time, or `null` when the bank only sent the date (Pluggy fills those with 23:59). */
  time: string | null
  description: string
  counterparty: Counterparty
  category: string | null
  operationType: string | null
  /** Signed: negative for money leaving the account. */
  amount: number
}

export type StatementDay = { date: string; entries: StatementEntry[] }

export type MonthStatement = {
  month: Month
  totals: { inflow: number; outflow: number; net: number }
  days: StatementDay[]
}

export type Payee = {
  key: string
  name: string
  documentType: 'CPF' | 'CNPJ' | null
  total: number
  count: number
  months: Month[]
  /** Paid in every month of the window. */
  recurring: boolean
}

const TIME_ZONE = 'America/Sao_Paulo'
const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE })
const timeFormat = new Intl.DateTimeFormat('pt-BR', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' })

const round = (value: number) => Math.round(value * 100) / 100
const digits = (value: string | undefined) => (value ?? '').replace(/\D/g, '')

/** Calendar day (`YYYY-MM-DD`) in Brazil's time zone: a 22h purchase belongs to that day, not the next UTC one. */
export function localDay(date: Date): string {
  return dayFormat.format(date)
}

export function localMonth(date: Date): Month {
  return localDay(date).slice(0, 7)
}

/** Bank feeds prefix the counterparty with the operation ("Pix enviado FULANO"); keep only the name. */
const DESCRIPTION_PREFIX =
  /^(pix qr code|pix (enviado|recebido)( para| de)?|transfer[eê]ncia (enviada|recebida)( pelo pix)?|pagamento de|compra d[eé]bito|d[eé]bito autom[aá]tico)\s*/i

export function cleanDescription(description: string): string {
  // Prefixes stack ("Pagamento de Pix QR Code FULANO"), so strip until none is left.
  let cleaned = description.trim()
  for (let previous = ''; previous !== cleaned; ) {
    previous = cleaned
    cleaned = cleaned.replace(DESCRIPTION_PREFIX, '').trim()
  }
  return cleaned || description.trim()
}

const LOWERCASE_WORDS = new Set(['de', 'da', 'do', 'das', 'dos', 'e'])

/** Bank feeds often SHOUT names ("ELENITA MARIA SILVA"); show them as "Elenita Maria Silva". Mixed case is kept. */
export function displayName(name: string): string {
  if (name !== name.toUpperCase() || !/\p{L}/u.test(name)) return name
  return name
    .toLowerCase()
    .split(' ')
    .map((word, index) => {
      if (word.includes('.')) return word.toUpperCase() // abbreviations: S.A., LTDA.
      if (index > 0 && LOWERCASE_WORDS.has(word)) return word
      // Card feeds glue processor and merchant with "*" ("MERCADOLIVRE*LOJA"): capitalize both sides.
      return word.replace(/(^|\*)(\p{L})/gu, (_, before: string, letter: string) => before + letter.toUpperCase())
    })
    .join(' ')
}

const normalizeName = (name: string) =>
  name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

/** Who received the money (outflow) or sent it (inflow). */
export function counterpartyOf(tx: StatementTransactionInput): Counterparty {
  const participant = tx.type === 'DEBIT' ? tx.paymentData?.receiver : tx.paymentData?.payer
  const document = digits(participant?.documentNumber?.value)
  if (document) {
    return {
      key: `doc:${document}`,
      name: displayName(participant?.name?.trim() || cleanDescription(tx.description)),
      documentType: participant?.documentNumber?.type ?? (document.length > 11 ? 'CNPJ' : 'CPF'),
    }
  }

  const cnpj = digits(tx.merchant?.cnpj)
  if (cnpj) {
    return {
      key: `doc:${cnpj}`,
      name: displayName(tx.merchant?.name?.trim() || tx.merchant?.businessName?.trim() || cleanDescription(tx.description)),
      documentType: 'CNPJ',
    }
  }

  const name = displayName(cleanDescription(tx.description))
  return { key: `name:${normalizeName(name)}`, name, documentType: null }
}

/** Older entries carry only a date; Pluggy stamps them 23:59:59 (São Paulo), which is noise, not a time. */
function entryTime(date: Date): string | null {
  const time = timeFormat.format(date)
  return time === '23:59' ? null : time
}

const signedAmount = (tx: StatementTransactionInput) => (tx.type === 'DEBIT' ? -Math.abs(tx.amount) : Math.abs(tx.amount))

export function buildMonthStatement(transactions: StatementTransactionInput[], month: Month): MonthStatement {
  const inMonth = transactions
    .filter((tx) => localMonth(tx.date) === month)
    .sort((a, b) => b.date.getTime() - a.date.getTime())

  const days = new Map<string, StatementEntry[]>()
  let inflow = 0
  let outflow = 0
  for (const tx of inMonth) {
    const amount = signedAmount(tx)
    if (amount >= 0) inflow += amount
    else outflow -= amount

    const day = localDay(tx.date)
    const entries = days.get(day) ?? []
    entries.push({
      id: tx.id,
      date: day,
      time: entryTime(tx.date),
      description: tx.description,
      counterparty: counterpartyOf(tx),
      category: tx.category ?? null,
      operationType: tx.operationType ?? null,
      amount: round(amount),
    })
    days.set(day, entries)
  }

  return {
    month,
    totals: { inflow: round(inflow), outflow: round(outflow), net: round(inflow - outflow) },
    days: [...days].map(([date, entries]) => ({ date, entries })),
  }
}

/** A payment registered on one of your card bills (amount and date), used to recognize it in the bank feed. */
export type KnownBillPayment = { amount: number; date: Date }

const BILL_PAYMENT_DAYS = 3
const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Paying a credit card bill moves money between your own products; it is not spending. Some banks flag it,
 * others send a plain Pix to the issuer (e.g. "Mercado Pago Instituição de Pagamento"), so also match it
 * against the payments recorded on your card bills: same amount to the cent, within a few days.
 */
export function isCardBillPayment(tx: StatementTransactionInput, billPayments: readonly KnownBillPayment[] = []): boolean {
  if (tx.category === 'Credit card payment' || tx.operationType === 'PAGAMENTO_FATURA') return true
  const cents = Math.round(Math.abs(tx.amount) * 100)
  return billPayments.some(
    (payment) =>
      Math.round(payment.amount * 100) === cents &&
      Math.abs(payment.date.getTime() - tx.date.getTime()) <= BILL_PAYMENT_DAYS * DAY_MS,
  )
}

/** Transfer to an account of the same person, by Pluggy's category or by the receiver's document. */
export function isOwnTransfer(tx: StatementTransactionInput, ownerDocuments: ReadonlySet<string>): boolean {
  if (tx.category === 'Same person transfer') return true
  const receiver = digits(tx.paymentData?.receiver?.documentNumber?.value)
  return receiver !== '' && ownerDocuments.has(receiver)
}

/**
 * Real spending in the window: outflows that are not card bill payments (already counted in the bills) nor
 * transfers to yourself. Shared by every "who do I pay" analysis so they agree with each other.
 */
function* spending(
  transactions: StatementTransactionInput[],
  window: ReadonlySet<Month>,
  ownerDocuments: ReadonlySet<string>,
  billPayments: readonly KnownBillPayment[],
): Generator<{ tx: StatementTransactionInput; month: Month }> {
  for (const tx of transactions) {
    if (tx.type !== 'DEBIT' || tx.amount === 0) continue
    const month = localMonth(tx.date)
    if (!window.has(month) || isCardBillPayment(tx, billPayments) || isOwnTransfer(tx, ownerDocuments)) continue
    yield { tx, month }
  }
}

/** Who received the most money across `months`, leaving out card bill payments and transfers to yourself. */
export function topPayees(
  transactions: StatementTransactionInput[],
  months: Month[],
  ownerDocuments: ReadonlySet<string>,
  limit: number,
  billPayments: readonly KnownBillPayment[] = [],
): Payee[] {
  const window = new Set(months)
  const groups = new Map<string, Payee & { latest: number }>()

  for (const { tx, month } of spending(transactions, window, ownerDocuments, billPayments)) {
    const counterparty = counterpartyOf(tx)
    const group = groups.get(counterparty.key) ?? {
      ...counterparty,
      total: 0,
      count: 0,
      months: [],
      recurring: false,
      latest: 0,
    }
    group.total += Math.abs(tx.amount)
    group.count += 1
    if (!group.months.includes(month)) group.months.push(month)
    // Names drift ("FULANO DE T" vs "Fulano de Tal"); show the most recent one.
    if (tx.date.getTime() > group.latest) {
      group.latest = tx.date.getTime()
      group.name = counterparty.name
    }
    groups.set(counterparty.key, group)
  }

  return [...groups.values()]
    .map(({ latest: _latest, ...payee }) => ({
      ...payee,
      total: round(payee.total),
      months: payee.months.sort(),
      recurring: payee.months.length === window.size,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, limit)
}

export type RecurringPayee = Counterparty & {
  /** Amount paid in each month of the window, oldest first. */
  monthly: { month: Month; amount: number }[]
  /** Median of the monthly amounts: robust to one unusual month. */
  suggestedAmount: number
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2
}

/**
 * Payees you sent money to in every one of `months` (same document or name), as candidates for recurring
 * expenses. Uses the same spending filter as `topPayees`, so card bill payments never come back as a
 * "recurring Pix" and get counted twice next to the bills.
 */
export function recurringPayees(
  transactions: StatementTransactionInput[],
  months: Month[],
  ownerDocuments: ReadonlySet<string>,
  billPayments: readonly KnownBillPayment[] = [],
): RecurringPayee[] {
  const window = new Set(months)
  const groups = new Map<string, { counterparty: Counterparty; latest: number; byMonth: Map<Month, number> }>()

  for (const { tx, month } of spending(transactions, window, ownerDocuments, billPayments)) {
    const counterparty = counterpartyOf(tx)
    const group = groups.get(counterparty.key) ?? { counterparty, latest: 0, byMonth: new Map() }
    group.byMonth.set(month, (group.byMonth.get(month) ?? 0) + Math.abs(tx.amount))
    if (tx.date.getTime() > group.latest) {
      group.latest = tx.date.getTime()
      group.counterparty = counterparty
    }
    groups.set(counterparty.key, group)
  }

  return [...groups.values()]
    .filter((group) => group.byMonth.size === window.size)
    .map(({ counterparty, byMonth }) => {
      const monthly = [...months].sort().map((month) => ({ month, amount: round(byMonth.get(month)!) }))
      return { ...counterparty, monthly, suggestedAmount: round(median(monthly.map((m) => m.amount))) }
    })
    .sort((a, b) => b.suggestedAmount - a.suggestedAmount)
}
