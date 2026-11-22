import { ChevronLeftIcon, ChevronRightIcon, CreditCardIcon } from '@primer/octicons-react'
import { Banner, Heading, IconButton, Label, SkeletonBox, Stack } from '@primer/react'
import type { CardSummary, Summary } from '../api'
import { formatCurrency, formatDay, formatMonth, shiftMonth } from '../format'
import * as List from '../ui/List'
import styles from './SummaryPanel.module.css'
import { useSummary } from './useSummary'

const statusLabel: Record<CardSummary['status'], { text: string; variant: 'success' | 'attention' | 'secondary' }> = {
  paid: { text: 'Paga', variant: 'success' },
  due: { text: 'Em aberto', variant: 'attention' },
  open: { text: 'Prevista', variant: 'secondary' },
}

function dueText(card: CardSummary) {
  if (!card.dueDate) return 'Vencimento desconhecido'
  return `Vence ${formatDay(card.dueDate)}${card.dueDateEstimated ? ' (estimado)' : ''}`
}

function totalNote(summary: Summary) {
  if (summary.cards.length === 0) return 'Nenhum cartão nas conexões cadastradas.'
  if (summary.pending === 0) return 'Tudo pago.'
  const paid = summary.total - summary.pending
  if (summary.cards.some((card) => card.status === 'open')) {
    return 'Algumas faturas ainda não fecharam; o valor pode subir até o fechamento.'
  }
  return paid > 0 ? `${formatCurrency(paid)} já pago de ${formatCurrency(summary.total)}.` : null
}

function CardRow({ card }: { card: CardSummary }) {
  const label = statusLabel[card.status]
  return (
    <List.Item>
      <List.Avatar>
        <CreditCardIcon size={16} />
      </List.Avatar>
      <List.Body>
        <List.Name>{card.name}</List.Name>
        <List.Meta>
          <span>{card.itemLabel}</span>
          {card.number && <List.Code>•••• {card.number}</List.Code>}
          <span>{dueText(card)}</span>
          {card.minimumPayment !== null && card.status === 'due' && (
            <span>Mínimo {formatCurrency(card.minimumPayment)}</span>
          )}
        </List.Meta>
      </List.Body>
      <List.Trailing>
        {card.amount === 0 ? (
          <List.Muted>Sem lançamentos</List.Muted>
        ) : (
          <>
            <List.Amount>{formatCurrency(card.amount)}</List.Amount>
            <Label variant={label.variant}>{label.text}</Label>
          </>
        )}
      </List.Trailing>
    </List.Item>
  )
}

function SummarySkeleton() {
  return (
    <Stack gap="normal" aria-busy="true" aria-label="Carregando faturas">
      <SkeletonBox width="12rem" height="var(--base-size-40)" />
      <List.Root>
        {[0, 1, 2].map((key) => (
          <List.Item key={key}>
            <SkeletonBox width="var(--base-size-32)" height="var(--base-size-32)" />
            <List.Body>
              <SkeletonBox width="40%" height="var(--base-size-16)" />
              <SkeletonBox width="55%" height="var(--base-size-12)" />
            </List.Body>
            <SkeletonBox width="5rem" height="var(--base-size-16)" />
          </List.Item>
        ))}
      </List.Root>
    </Stack>
  )
}

function MonthNav({ month, onChange }: { month: string; onChange: (month: string) => void }) {
  return (
    <div className={styles.monthNav}>
      <IconButton
        icon={ChevronLeftIcon}
        variant="invisible"
        aria-label="Mês anterior"
        onClick={() => onChange(shiftMonth(month, -1))}
      />
      <span className={styles.monthName} aria-live="polite">
        {formatMonth(month)}
      </span>
      <IconButton
        icon={ChevronRightIcon}
        variant="invisible"
        aria-label="Próximo mês"
        onClick={() => onChange(shiftMonth(month, 1))}
      />
    </div>
  )
}

function SummaryTotal({ summary }: { summary: Summary }) {
  const note = totalNote(summary)
  return (
    <div className={styles.total}>
      <span className={styles.totalLabel}>{summary.pending > 0 ? 'A pagar no mês' : 'Total do mês'}</span>
      <p className={styles.totalValue}>{formatCurrency(summary.pending > 0 ? summary.pending : summary.total)}</p>
      {note && <span className={styles.totalNote}>{note}</span>}
    </div>
  )
}

export function SummaryPanel() {
  const {
    state: { month, summary, error },
    actions,
  } = useSummary()

  return (
    <section aria-labelledby="bills-heading">
      <Stack gap="normal">
        <Stack direction="horizontal" justify="space-between" align="center" wrap="wrap" gap="normal">
          <Heading as="h2" variant="medium" id="bills-heading">
            Faturas
          </Heading>
          {month && <MonthNav month={month} onChange={actions.goToMonth} />}
        </Stack>

        {error && <Banner variant="critical" title="Não foi possível carregar as faturas" description={error} />}
        {!summary && !error && <SummarySkeleton />}

        {summary && (
          <>
            <SummaryTotal summary={summary} />
            {summary.errors.map((failure) => (
              <Banner
                key={failure.itemId}
                variant="warning"
                title={`${failure.itemLabel} ficou de fora`}
                description={`${failure.message}. O total acima não inclui os cartões dela.`}
              />
            ))}
            {summary.cards.length > 0 && (
              <List.Root>
                {summary.cards.map((card) => (
                  <CardRow key={card.accountId} card={card} />
                ))}
              </List.Root>
            )}
          </>
        )}
      </Stack>
    </section>
  )
}
