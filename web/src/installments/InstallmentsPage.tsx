import { FilterIcon, StackIcon, XIcon } from '@primer/octicons-react'
import { Banner, Button, Heading, ProgressBar, SegmentedControl, SkeletonBox, Stack, VisuallyHidden } from '@primer/react'
import { Blankslate } from '@primer/react/experimental'
import { api, type Installment } from '../api'
import { formatCurrency, formatMonthYear, formatShortDate } from '../format'
import { useConnections } from '../items/connections'
import { useRouter } from '../router/router'
import { FilterMenu } from '../ui/FilterMenu'
import * as List from '../ui/List'
import { useApi } from '../useApi'
import {
  applyFilters,
  cardOptions,
  endsOptions,
  FILTER_KEYS,
  hasActiveFilters,
  readFilters,
  remainingOptions,
  sortOptions,
  summarize,
  totalOptions,
} from './filters'
import styles from './InstallmentsPage.module.css'
import { OneTimePurchasesView } from './OneTimePurchasesView'
import { readView, VIEW_KEY, views } from './views'

function InstallmentsSummary({ purchases, total }: { purchases: Installment[]; total: number }) {
  const totals = summarize(purchases)
  const count = purchases.length
  const filtered = count !== total
  return (
    <div className={styles.summary}>
      <p className={styles.label}>Falta pagar{filtered ? ' (filtrado)' : ''}</p>
      <p className={styles.value}>{formatCurrency(totals.remaining)}</p>
      <ul className={styles.facts}>
        <li>
          {filtered ? (
            <>
              <strong>{count}</strong> de {total} compras
            </>
          ) : (
            <>
              <strong>{count}</strong> {count === 1 ? 'compra parcelada ativa' : 'compras parceladas ativas'}
            </>
          )}
        </li>
        <li>
          Já pago <strong>{formatCurrency(totals.paid)}</strong>
        </li>
        {totals.nextMonth && (
          <li>
            Na fatura de {formatMonthYear(totals.nextMonth)} <strong>{formatCurrency(totals.nextMonthAmount)}</strong>
          </li>
        )}
      </ul>
    </div>
  )
}

function InstallmentFilters({ purchases }: { purchases: Installment[] }) {
  const {
    state: { query },
    actions: { setQuery },
  } = useRouter()
  const cards = cardOptions(purchases)
  const filters = readFilters(query, cards)
  const set = (key: keyof typeof FILTER_KEYS) => (value: string) => setQuery({ [FILTER_KEYS[key]]: value })

  return (
    <div className={styles.filters} role="group" aria-label="Filtros de parcelamentos">
      <FilterMenu label="Cartão" options={cards} value={filters.card} onChange={set('card')} />
      <FilterMenu label="Faltam" options={remainingOptions} value={filters.remaining} onChange={set('remaining')} />
      <FilterMenu label="Valor total" options={totalOptions} value={filters.total} onChange={set('total')} />
      <FilterMenu label="Termina" options={endsOptions} value={filters.ends} onChange={set('ends')} />
      <FilterMenu label="Ordenar" options={sortOptions} value={filters.sort} onChange={set('sort')} />
      {hasActiveFilters(filters) && (
        <Button
          size="small"
          variant="invisible"
          leadingVisual={XIcon}
          onClick={() =>
            setQuery({
              [FILTER_KEYS.card]: null,
              [FILTER_KEYS.remaining]: null,
              [FILTER_KEYS.total]: null,
              [FILTER_KEYS.ends]: null,
            })
          }
        >
          Limpar filtros
        </Button>
      )}
    </div>
  )
}

function NoMatches() {
  return (
    <Blankslate border>
      <Blankslate.Visual>
        <FilterIcon size={24} />
      </Blankslate.Visual>
      <Blankslate.Heading as="h3">Nenhuma compra com esses filtros</Blankslate.Heading>
      <Blankslate.Description>Ajuste ou limpe os filtros para ver os outros parcelamentos.</Blankslate.Description>
    </Blankslate>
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
function InstallmentPlansView() {
  const {
    state: { items },
  } = useConnections()
  const connectionsKey = items ? items.map((item) => item.id).join('|') : null
  const { data, error, loading } = useApi(connectionsKey === null ? null : `installments|${connectionsKey}`, api.installments)
  const {
    state: { query },
  } = useRouter()
  const visible = data ? applyFilters(data.purchases, readFilters(query, cardOptions(data.purchases))) : []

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
            <InstallmentsSummary purchases={visible} total={data.purchases.length} />
            <InstallmentFilters purchases={data.purchases} />
            {visible.length > 0 ? (
              <List.Root>
                {visible.map((purchase) => (
                  <InstallmentRow key={`${purchase.accountId}|${purchase.key}`} purchase={purchase} />
                ))}
              </List.Root>
            ) : (
              <NoMatches />
            )}
          </>
        )}
      </Stack>
    </section>
  )
}

/** Card purchases split in two sub-views: installment plans and purchases paid in full. */
export function InstallmentsPage() {
  const {
    state: { query },
    actions: { setQuery },
  } = useRouter()
  const view = readView(query)

  return (
    <Stack gap="normal">
      {/* Wrapped so the Stack does not stretch it; it only fills the row on narrow screens. */}
      <div>
        <SegmentedControl
          aria-label="Tipo de compra"
          fullWidth={{ narrow: true, regular: false, wide: false }}
          onChange={(index) => setQuery({ [VIEW_KEY]: index === 0 ? null : views[index]!.value })}
        >
          {views.map((option) => (
            <SegmentedControl.Button key={option.value} selected={option.value === view}>
              {option.label}
            </SegmentedControl.Button>
          ))}
        </SegmentedControl>
      </div>
      {view === 'avista' ? <OneTimePurchasesView /> : <InstallmentPlansView />}
    </Stack>
  )
}
