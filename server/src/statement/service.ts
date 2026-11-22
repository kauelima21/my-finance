import { cached } from '../cache.js'
import { addMonths, monthRange, type Month } from '../cards/billing.js'
import { NotFoundError, UpstreamError } from '../http/errors.js'
import { listItems, type Item } from '../items/repository.js'
import { pluggy } from '../pluggy.js'
import {
  buildMonthStatement,
  recurringPayees,
  topPayees,
  type RecurringPayee,
  type KnownBillPayment,
  type MonthStatement,
  type Payee,
  type StatementTransactionInput,
} from './analysis.js'

const TTL = 10 * 60 * 1000
/** Months in the top payees window, ending at (and including) the selected month. */
const PAYEES_WINDOW = 3

export type CheckingAccount = {
  id: string
  itemId: string
  itemLabel: string
  name: string
  number: string | null
  balance: number
}

type LoadFailure = { itemId: string; itemLabel: string; message: string }

const failure = (item: Item, reason: unknown): LoadFailure => {
  console.error(`Falha ao carregar contas de ${item.label}:`, reason)
  return { itemId: item.id, itemLabel: item.label, message: 'Não foi possível carregar as contas desta conexão' }
}

async function loadAccounts(): Promise<{ accounts: CheckingAccount[]; errors: LoadFailure[] }> {
  const items = listItems()
  const results = await Promise.allSettled(
    items.map((item) => cached(`accounts:${item.id}`, TTL, () => pluggy.fetchAccounts(item.id, 'BANK'))),
  )

  const accounts: CheckingAccount[] = []
  const errors: LoadFailure[] = []
  results.forEach((result, index) => {
    const item = items[index]!
    if (result.status === 'rejected') return void errors.push(failure(item, result.reason))
    for (const account of result.value.results) {
      accounts.push({
        id: account.id,
        itemId: item.id,
        itemLabel: item.label,
        name: account.name,
        number: account.number || null,
        balance: account.balance,
      })
    }
  })
  return { accounts: accounts.sort((a, b) => a.itemLabel.localeCompare(b.itemLabel, 'pt-BR')), errors }
}

export const listCheckingAccounts = loadAccounts

/** Transactions for `[firstMonth, lastMonth]`, padded by a day on each side so time-zone edges are not lost. */
function loadTransactions(accountId: string, firstMonth: Month, lastMonth: Month): Promise<StatementTransactionInput[]> {
  const from = new Date(`${monthRange(firstMonth).from}T00:00:00Z`)
  const to = new Date(`${monthRange(lastMonth).to}T00:00:00Z`)
  from.setUTCDate(from.getUTCDate() - 1)
  to.setUTCDate(to.getUTCDate() + 1)
  const dateFrom = from.toISOString().slice(0, 10)
  const dateTo = to.toISOString().slice(0, 10)

  return cached(`transactions:${accountId}:${dateFrom}:${dateTo}`, TTL, async () => {
    try {
      return await pluggy.fetchAllTransactions(accountId, { dateFrom, dateTo })
    } catch (err) {
      throw new UpstreamError('Não foi possível carregar as transações na Pluggy', err)
    }
  })
}

export async function getStatement(
  accountId: string,
  month: Month,
): Promise<MonthStatement & { account: CheckingAccount }> {
  const { accounts } = await loadAccounts()
  const account = accounts.find((candidate) => candidate.id === accountId)
  if (!account) throw new NotFoundError('Conta não encontrada nas conexões cadastradas')

  const transactions = await loadTransactions(account.id, month, month)
  return { account, ...buildMonthStatement(transactions, month) }
}

/** Your CPF (one per connection, usually the same), used to spot transfers to your own accounts. */
async function ownerDocuments(): Promise<Set<string>> {
  const items = listItems()
  const identities = await Promise.allSettled(
    items.map((item) => cached(`identity:${item.id}`, 24 * 60 * 60 * 1000, () => pluggy.fetchIdentityByItemId(item.id))),
  )
  const documents = new Set<string>()
  for (const identity of identities) {
    if (identity.status !== 'fulfilled') continue
    const document = (identity.value.document ?? identity.value.taxNumber ?? '').replace(/\D/g, '')
    if (document) documents.add(document)
  }
  return documents
}

/** Payments recorded on the bills of every registered card, to recognize bill payments sent as plain Pix. */
async function knownBillPayments(): Promise<KnownBillPayment[]> {
  const items = listItems()
  const cards = await Promise.allSettled(
    items.map((item) => cached(`credit-accounts:${item.id}`, TTL, () => pluggy.fetchAccounts(item.id, 'CREDIT'))),
  )
  const accountIds = cards.flatMap((result) => (result.status === 'fulfilled' ? result.value.results.map((a) => a.id) : []))
  const bills = await Promise.allSettled(
    accountIds.map((id) => cached(`bills:${id}`, TTL, () => pluggy.fetchCreditCardBills(id))),
  )
  return bills.flatMap((result) =>
    result.status === 'fulfilled'
      ? result.value.results.flatMap((bill) =>
          bill.payments.map((payment) => ({ amount: payment.amount, date: new Date(payment.paymentDate) })),
        )
      : [],
  )
}

export async function getTopPayees(
  month: Month,
  limit: number,
): Promise<{ from: Month; to: Month; payees: Payee[]; errors: LoadFailure[] }> {
  const months = Array.from({ length: PAYEES_WINDOW }, (_, index) => addMonths(month, index - PAYEES_WINDOW + 1))
  const [from, to] = [months[0]!, months.at(-1)!]

  const [{ accounts, errors }, owner, billPayments] = await Promise.all([
    loadAccounts(),
    ownerDocuments(),
    knownBillPayments(),
  ])
  const perAccount = await Promise.allSettled(accounts.map((account) => loadTransactions(account.id, from, to)))

  const transactions: StatementTransactionInput[] = []
  perAccount.forEach((result, index) => {
    const account = accounts[index]!
    if (result.status === 'fulfilled') transactions.push(...result.value)
    else errors.push({ itemId: account.itemId, itemLabel: account.itemLabel, message: 'Não foi possível carregar as transações desta conta' })
  })

  return { from, to, payees: topPayees(transactions, months, owner, limit, billPayments), errors }
}

/** Payees paid in every one of `months` across all checking accounts (connections that fail are skipped). */
export async function getRecurringPayees(months: Month[]): Promise<RecurringPayee[]> {
  const sorted = [...months].sort()
  const [{ accounts }, owner, billPayments] = await Promise.all([loadAccounts(), ownerDocuments(), knownBillPayments()])
  const perAccount = await Promise.allSettled(
    accounts.map((account) => loadTransactions(account.id, sorted[0]!, sorted.at(-1)!)),
  )
  const transactions = perAccount.flatMap((result) => (result.status === 'fulfilled' ? result.value : []))
  return recurringPayees(transactions, months, owner, billPayments)
}
