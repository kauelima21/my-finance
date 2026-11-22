import { InboxIcon, PlugIcon } from '@primer/octicons-react'
import { Banner } from '@primer/react'
import { Blankslate } from '@primer/react/experimental'
import { api, type Statement } from '../api'
import { currentMonth, formatMonth, formatSignedCurrency } from '../format'
import { useConnections } from '../items/connections'
import { paths, useRouter } from '../router/router'
import { MonthHeader } from '../ui/MonthHeader'
import { useApi } from '../useApi'
import { AccountPicker } from './AccountPicker'
import { StatementList, StatementListSkeleton } from './StatementList'
import styles from './StatementPage.module.css'
import { TopPayeesCard } from './TopPayeesCard'

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

function MonthTotals({ totals }: { totals: Statement['totals'] }) {
  return (
    <dl className={styles.totals}>
      <div className={styles.total}>
        <dt className={styles.totalLabel}>Entradas</dt>
        <dd className={`${styles.totalValue} ${styles.inflow}`}>{formatSignedCurrency(totals.inflow)}</dd>
      </div>
      <div className={styles.total}>
        <dt className={styles.totalLabel}>Saídas</dt>
        <dd className={styles.totalValue}>{formatSignedCurrency(-totals.outflow)}</dd>
      </div>
      <div className={styles.total}>
        <dt className={styles.totalLabel}>Saldo do mês</dt>
        <dd className={styles.totalValue}>{formatSignedCurrency(totals.net)}</dd>
      </div>
    </dl>
  )
}

function NoAccounts() {
  const {
    actions: { navigate },
  } = useRouter()
  return (
    <Blankslate border spacious>
      <Blankslate.Visual>
        <PlugIcon size={24} />
      </Blankslate.Visual>
      <Blankslate.Heading as="h3">Nenhuma conta corrente</Blankslate.Heading>
      <Blankslate.Description>
        O extrato vem das contas correntes das suas conexões do MeuPluggy.
      </Blankslate.Description>
      <Blankslate.PrimaryAction onClick={() => navigate(paths.connections)}>Ir para Conexões</Blankslate.PrimaryAction>
    </Blankslate>
  )
}

function EmptyMonth({ month }: { month: string }) {
  return (
    <Blankslate border>
      <Blankslate.Visual>
        <InboxIcon size={24} />
      </Blankslate.Visual>
      <Blankslate.Heading as="h3">Sem movimentação</Blankslate.Heading>
      <Blankslate.Description>Nenhum lançamento nesta conta em {formatMonth(month)}.</Blankslate.Description>
    </Blankslate>
  )
}

/** Monthly statement of one checking account, plus who received the most money in the last 3 months. */
export function StatementPage() {
  const {
    state: { query },
    actions: { setQuery },
  } = useRouter()
  const {
    state: { items },
  } = useConnections()

  const connectionsKey = items ? items.map((item) => item.id).join('|') : null
  const requestedMonth = query.get('mes')
  const month = requestedMonth && MONTH.test(requestedMonth) ? requestedMonth : currentMonth()

  const accounts = useApi(connectionsKey === null ? null : `accounts|${connectionsKey}`, api.accounts)
  const accountList = accounts.data?.accounts ?? []
  const account = accountList.find((candidate) => candidate.id === query.get('conta')) ?? accountList[0] ?? null

  const statement = useApi(account ? `statement|${account.id}|${month}` : null, () =>
    api.statement(account!.id, month),
  )
  const payees = useApi(accountList.length > 0 ? `payees|${month}|${connectionsKey}` : null, () => api.topPayees(month))

  const noAccounts = accounts.data !== null && accountList.length === 0

  return (
    <section aria-labelledby="statement-heading" className={`${styles.page} ${styles.days}`}>
      <MonthHeader id="statement-heading" month={month} fallback="Extrato" onChange={(next) => setQuery({ mes: next })}>
        {account && (
          <AccountPicker accounts={accountList} selected={account} onChange={(id) => setQuery({ conta: id })} />
        )}
      </MonthHeader>

      {statement.data && <MonthTotals totals={statement.data.totals} />}

      <div className={styles.columns}>
        {!noAccounts && (
          <aside className={styles.aside}>
            <TopPayeesCard data={payees.data} error={payees.error} />
          </aside>
        )}

        <div className={`${styles.main} ${styles.days}`}>
          {accounts.error && <Banner variant="critical" title="Não foi possível carregar as contas" description={accounts.error} />}
          {accounts.data?.errors.map((failure) => (
            <Banner key={failure.itemId} variant="warning" title={`${failure.itemLabel} ficou de fora`} description={failure.message} />
          ))}
          {noAccounts && <NoAccounts />}

          {statement.error && <Banner variant="critical" title="Não foi possível carregar o extrato" description={statement.error} />}
          {(accounts.loading || statement.loading) && <StatementListSkeleton />}
          {statement.data &&
            (statement.data.days.length > 0 ? <StatementList days={statement.data.days} /> : <EmptyMonth month={month} />)}
        </div>
      </div>
    </section>
  )
}
