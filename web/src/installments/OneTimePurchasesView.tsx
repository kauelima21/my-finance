import { CreditCardIcon } from '@primer/octicons-react'
import { Banner, SkeletonBox, Stack } from '@primer/react'
import { Blankslate } from '@primer/react/experimental'
import { api, type OneTimePurchase } from '../api'
import { currentMonth, formatCurrency, formatShortDate, shiftMonth } from '../format'
import { useConnections } from '../items/connections'
import { useRouter } from '../router/router'
import * as List from '../ui/List'
import { MonthHeader } from '../ui/MonthHeader'
import { useApi } from '../useApi'
import styles from './InstallmentsPage.module.css'

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

/** Total per card, largest first, so the summary says where the money went. */
function totalsByCard(purchases: OneTimePurchase[]) {
  const cards = new Map<string, { label: string; total: number }>()
  for (const purchase of purchases) {
    const label = `${purchase.itemLabel}${purchase.cardNumber ? ` ••${purchase.cardNumber}` : ''}`
    const card = cards.get(purchase.accountId) ?? { label, total: 0 }
    card.total = Math.round((card.total + purchase.amount) * 100) / 100
    cards.set(purchase.accountId, card)
  }
  return [...cards].map(([accountId, card]) => ({ accountId, ...card })).sort((a, b) => b.total - a.total)
}

function PurchasesSummary({ purchases, total }: { purchases: OneTimePurchase[]; total: number }) {
  const count = purchases.length
  return (
    <div className={styles.summary}>
      <p className={styles.label}>Total à vista na fatura</p>
      <p className={styles.value}>{formatCurrency(total)}</p>
      <ul className={styles.facts}>
        <li>
          <strong>{count}</strong> {count === 1 ? 'compra' : 'compras'}
        </li>
        {totalsByCard(purchases).map((card) => (
          <li key={card.accountId}>
            {card.label} <strong>{formatCurrency(card.total)}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}

function PurchaseRow({ purchase }: { purchase: OneTimePurchase }) {
  return (
    <List.Item>
      <List.Avatar>
        <CreditCardIcon size={16} />
      </List.Avatar>
      <List.Body>
        <List.Name>{purchase.description}</List.Name>
        <List.Meta>
          <span>{purchase.itemLabel}</span>
          {purchase.cardNumber && <List.Code>•••• {purchase.cardNumber}</List.Code>}
          <span>compra {formatShortDate(purchase.date)}</span>
        </List.Meta>
      </List.Body>
      <List.Trailing>
        <List.Amount>{formatCurrency(purchase.amount)}</List.Amount>
      </List.Trailing>
    </List.Item>
  )
}

function PurchasesSkeleton() {
  return (
    <Stack gap="normal" aria-busy="true" aria-label="Carregando compras à vista">
      <SkeletonBox width="14rem" height="var(--base-size-40)" />
      <List.Root>
        {[0, 1, 2, 3].map((row) => (
          <List.Item key={row}>
            <SkeletonBox width="var(--base-size-32)" height="var(--base-size-32)" />
            <List.Body>
              <SkeletonBox width="40%" height="var(--base-size-16)" />
              <SkeletonBox width="30%" height="var(--base-size-12)" />
            </List.Body>
            <SkeletonBox width="5rem" height="var(--base-size-16)" />
          </List.Item>
        ))}
      </List.Root>
    </Stack>
  )
}

function NoPurchases() {
  return (
    <Blankslate border spacious>
      <Blankslate.Visual>
        <CreditCardIcon size={24} />
      </Blankslate.Visual>
      <Blankslate.Heading as="h3">Nenhuma compra à vista nesta fatura</Blankslate.Heading>
      <Blankslate.Description>Use as setas para ver outra fatura.</Blankslate.Description>
    </Blankslate>
  )
}

/** Card purchases paid in full that land on the bill due in the chosen month (next month by default). */
export function OneTimePurchasesView() {
  const {
    state: { items },
  } = useConnections()
  const {
    state: { query },
    actions: { setQuery },
  } = useRouter()
  const requested = query.get('mes')
  const month = requested && MONTH.test(requested) ? requested : shiftMonth(currentMonth(), 1)
  const connectionsKey = items ? items.map((item) => item.id).join('|') : null
  const { data, error, loading } = useApi(connectionsKey === null ? null : `one-time|${month}|${connectionsKey}`, () =>
    api.oneTimePurchases(month),
  )

  return (
    <section aria-labelledby="one-time-heading">
      <Stack gap="normal">
        <MonthHeader id="one-time-heading" month={month} fallback="À vista" onChange={(next) => setQuery({ mes: next })} />
        {error && <Banner variant="critical" title="Não foi possível carregar as compras à vista" description={error} />}
        {data?.errors.map((failure) => (
          <Banner
            key={failure.itemId}
            variant="warning"
            title={`${failure.itemLabel} ficou de fora`}
            description={`${failure.message}. O total não inclui os cartões dela.`}
          />
        ))}
        {(loading || connectionsKey === null) && !error && <PurchasesSkeleton />}

        {data && data.purchases.length === 0 && <NoPurchases />}
        {data && data.purchases.length > 0 && (
          <>
            <PurchasesSummary purchases={data.purchases} total={data.total} />
            <List.Root>
              {data.purchases.map((purchase) => (
                <PurchaseRow key={`${purchase.accountId}|${purchase.id}`} purchase={purchase} />
              ))}
            </List.Root>
          </>
        )}
      </Stack>
    </section>
  )
}
