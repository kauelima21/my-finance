import { NoteIcon, OrganizationIcon, PersonIcon } from '@primer/octicons-react'
import { Banner, Label, SkeletonBox } from '@primer/react'
import type { Payee, TopPayees } from '../api'
import { formatCurrency, formatMonthSpan } from '../format'
import * as List from '../ui/List'
import styles from './StatementPage.module.css'

function PayeeIcon({ documentType }: { documentType: Payee['documentType'] }) {
  if (documentType === 'CPF') return <PersonIcon size={16} />
  if (documentType === 'CNPJ') return <OrganizationIcon size={16} />
  return <NoteIcon size={16} />
}

function PayeeRow({ payee }: { payee: Payee }) {
  return (
    <List.Item>
      <List.Avatar>
        <PayeeIcon documentType={payee.documentType} />
      </List.Avatar>
      <List.Body>
        <span className={styles.payeeName} title={payee.name}>
          {payee.name}
        </span>
        <List.Meta>
          <span>{payee.count === 1 ? '1 pagamento' : `${payee.count} pagamentos`}</span>
          {payee.documentType && <span>{payee.documentType}</span>}
        </List.Meta>
      </List.Body>
      <List.Trailing>
        <List.Amount>{formatCurrency(payee.total)}</List.Amount>
        {payee.recurring && (
          <Label variant="accent">Recorrente</Label>
        )}
      </List.Trailing>
    </List.Item>
  )
}

type Props = { data: TopPayees | null; error: string | null }

/** Who received the most money in the 3 months up to the selected one, across every checking account. */
export function TopPayeesCard({ data, error }: Props) {
  return (
    <section aria-labelledby="payees-heading">
      <div className={styles.asideHeader}>
        <h3 id="payees-heading" className={styles.asideTitle}>
          Top recebedores
        </h3>
        <span className={styles.caption}>
          {data ? `${formatMonthSpan(data.from, data.to)} · todas as contas correntes` : 'Últimos 3 meses'}
        </span>
      </div>

      {error && <Banner variant="critical" title="Não foi possível calcular" description={error} />}
      {data?.errors.map((failure) => (
        <Banner key={failure.itemId} variant="warning" title={`${failure.itemLabel} ficou de fora`} description={failure.message} />
      ))}

      {!data && !error && (
        <List.Root aria-busy="true" aria-label="Carregando recebedores">
          {[0, 1, 2].map((row) => (
            <List.Item key={row}>
              <SkeletonBox width="var(--base-size-32)" height="var(--base-size-32)" />
              <List.Body>
                <SkeletonBox width="60%" height="var(--base-size-16)" />
                <SkeletonBox width="35%" height="var(--base-size-12)" />
              </List.Body>
            </List.Item>
          ))}
        </List.Root>
      )}

      {data && data.payees.length === 0 && (
        <span className={styles.caption}>Nenhum pagamento nesse período.</span>
      )}

      {data && data.payees.length > 0 && (
        <List.Root>
          {data.payees.map((payee) => (
            <PayeeRow key={payee.key} payee={payee} />
          ))}
        </List.Root>
      )}
    </section>
  )
}
