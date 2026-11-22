import { ArrowDownIcon, ArrowUpIcon } from '@primer/octicons-react'
import { SkeletonBox } from '@primer/react'
import type { Statement, StatementEntry } from '../api'
import { formatSignedCurrency, formatWeekday } from '../format'
import * as List from '../ui/List'
import styles from './StatementPage.module.css'

const methodLabels: Record<string, string> = {
  PIX: 'Pix',
  BOLETO: 'Boleto',
  CARTAO: 'Cartão',
  TED: 'TED',
  DOC: 'DOC',
  CONVENIO_ARRECADACAO: 'Conta de consumo',
  OPERACAO_CREDITO: 'Crédito',
}

function EntryRow({ entry }: { entry: StatementEntry }) {
  const inflow = entry.amount > 0
  const method = entry.operationType ? methodLabels[entry.operationType] : undefined
  return (
    <List.Item>
      <List.Avatar>{inflow ? <ArrowDownIcon size={16} /> : <ArrowUpIcon size={16} />}</List.Avatar>
      <List.Body>
        <List.Name>{entry.counterparty.name}</List.Name>
        <List.Meta>
          {method && <span>{method}</span>}
          <span>{entry.time}</span>
        </List.Meta>
      </List.Body>
      <List.Trailing>
        <span className={inflow ? styles.inflow : undefined}>
          <List.Amount>{formatSignedCurrency(entry.amount)}</List.Amount>
        </span>
      </List.Trailing>
    </List.Item>
  )
}

export function StatementList({ days }: { days: Statement['days'] }) {
  return (
    <div className={styles.days}>
      {days.map((day) => (
        <section key={day.date} className={styles.day} aria-labelledby={`day-${day.date}`}>
          <h3 id={`day-${day.date}`} className={styles.dayHeading}>
            {formatWeekday(day.date)}
          </h3>
          <List.Root>
            {day.entries.map((entry) => (
              <EntryRow key={entry.id} entry={entry} />
            ))}
          </List.Root>
        </section>
      ))}
    </div>
  )
}

export function StatementListSkeleton() {
  return (
    <div className={styles.days} aria-busy="true" aria-label="Carregando extrato">
      {[0, 1].map((day) => (
        <div key={day} className={styles.day}>
          <SkeletonBox width="10rem" height="var(--base-size-12)" />
          <List.Root>
            {[0, 1, 2].map((row) => (
              <List.Item key={row}>
                <SkeletonBox width="var(--base-size-32)" height="var(--base-size-32)" />
                <List.Body>
                  <SkeletonBox width="45%" height="var(--base-size-16)" />
                  <SkeletonBox width="20%" height="var(--base-size-12)" />
                </List.Body>
                <SkeletonBox width="5rem" height="var(--base-size-16)" />
              </List.Item>
            ))}
          </List.Root>
        </div>
      ))}
    </div>
  )
}
