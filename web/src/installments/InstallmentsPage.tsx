import { StackIcon } from '@primer/octicons-react'
import { Banner, Heading, ProgressBar, SkeletonBox, Stack, VisuallyHidden } from '@primer/react'
import { Blankslate } from '@primer/react/experimental'
import { api, type ActiveInstallments, type Installment } from '../api'
import { formatCurrency, formatMonthYear, formatShortDate } from '../format'
import { useConnections } from '../items/connections'
import * as List from '../ui/List'
import { useApi } from '../useApi'
import styles from './InstallmentsPage.module.css'

function InstallmentsSummary({ data }: { data: ActiveInstallments }) {
  const count = data.purchases.length
  const nextMonth = data.purchases
    .map((purchase) => purchase.nextMonth)
    .filter((month): month is string => month !== null)
    .sort()[0]

  return (
    <div className={styles.summary}>
      <p className={styles.label}>Falta pagar</p>
      <p className={styles.value}>{formatCurrency(data.totals.remaining)}</p>
      <ul className={styles.facts}>
        <li>
          <strong>{count}</strong> {count === 1 ? 'compra parcelada ativa' : 'compras parceladas ativas'}
        </li>
        <li>
          Já pago <strong>{formatCurrency(data.totals.paid)}</strong>
        </li>
        {nextMonth && (
          <li>
            Na fatura de {formatMonthYear(nextMonth)} <strong>{formatCurrency(data.totals.nextMonth)}</strong>
          </li>
        )}
      </ul>
    </div>
  )
}

function InstallmentRow({ purchase }: { purchase: Installment }) {
  const progress = Math.round((purchase.paidCount / purchase.totalInstallments) * 100)
  return (
    <List.Item>
      <List.Avatar>
        <StackIcon size={16} />
      </List.Avatar>
      <List.Body>
        <List.Name>{purchase.description}</List.Name>
        <List.Meta>
          <span>{purchase.itemLabel}</span>
          {purchase.cardNumber && <List.Code>•••• {purchase.cardNumber}</List.Code>}
          <span>
            {purchase.paidCount} de {purchase.totalInstallments} pagas
          </span>
          <span>compra {formatShortDate(purchase.purchaseDate)}</span>
          {purchase.lastMonth && <span>até {formatMonthYear(purchase.lastMonth)}</span>}
        </List.Meta>
        <div className={styles.progress}>
          <ProgressBar
            progress={progress}
            barSize="small"
            aria-label={`${purchase.paidCount} de ${purchase.totalInstallments} parcelas pagas`}
          />
        </div>
      </List.Body>
      <List.Trailing>
        <List.Amount>{formatCurrency(purchase.remainingAmount)}</List.Amount>
        <span className={styles.trailingNote}>
          falta {purchase.remainingCount}× {formatCurrency(purchase.installmentAmount)}
        </span>
      </List.Trailing>
    </List.Item>
  )
}

function InstallmentsSkeleton() {
  return (
    <Stack gap="normal" aria-busy="true" aria-label="Carregando parcelamentos">
      <SkeletonBox width="14rem" height="var(--base-size-40)" />
      <List.Root>
        {[0, 1, 2, 3].map((row) => (
          <List.Item key={row}>
            <SkeletonBox width="var(--base-size-32)" height="var(--base-size-32)" />
            <List.Body>
              <SkeletonBox width="40%" height="var(--base-size-16)" />
              <SkeletonBox width="60%" height="var(--base-size-12)" />
            </List.Body>
            <SkeletonBox width="5rem" height="var(--base-size-16)" />
          </List.Item>
        ))}
      </List.Root>
    </Stack>
  )
}

function NoInstallments() {
  return (
    <Blankslate border spacious>
      <Blankslate.Visual>
        <StackIcon size={24} />
      </Blankslate.Visual>
      <Blankslate.Heading as="h3">Nenhum parcelamento ativo</Blankslate.Heading>
      <Blankslate.Description>Quando uma compra parcelada aparecer nos seus cartões, ela entra aqui.</Blankslate.Description>
    </Blankslate>
  )
}

/** Card purchases that still have installments to come, with what was already paid and what is left. */
export function InstallmentsPage() {
  const {
    state: { items },
  } = useConnections()
  const connectionsKey = items ? items.map((item) => item.id).join('|') : null
  const { data, error, loading } = useApi(connectionsKey === null ? null : `installments|${connectionsKey}`, api.installments)

  return (
    <section aria-labelledby="installments-heading">
      {/* The tab already names this screen; the heading stays for assistive tech. */}
      <VisuallyHidden>
        <Heading as="h2" id="installments-heading">
          Parcelamentos
        </Heading>
      </VisuallyHidden>

      <Stack gap="normal">
        {error && <Banner variant="critical" title="Não foi possível carregar os parcelamentos" description={error} />}
        {data?.errors.map((failure) => (
          <Banner
            key={failure.itemId}
            variant="warning"
            title={`${failure.itemLabel} ficou de fora`}
            description={`${failure.message}. Os totais não incluem os cartões dela.`}
          />
        ))}
        {(loading || connectionsKey === null) && !error && <InstallmentsSkeleton />}

        {data && data.purchases.length === 0 && <NoInstallments />}
        {data && data.purchases.length > 0 && (
          <>
            <InstallmentsSummary data={data} />
            <List.Root>
              {data.purchases.map((purchase) => (
                <InstallmentRow key={`${purchase.accountId}|${purchase.key}`} purchase={purchase} />
              ))}
            </List.Root>
          </>
        )}
      </Stack>
    </section>
  )
}
