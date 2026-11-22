import { KebabHorizontalIcon, NoteIcon, OrganizationIcon, PencilIcon, PersonIcon, PlusIcon, SyncIcon, TrashIcon, XIcon } from '@primer/octicons-react'
import { ActionList, ActionMenu, Banner, Button, IconButton, SkeletonBox, Stack, useConfirm } from '@primer/react'
import { useState, type ReactNode } from 'react'
import { api, type ManualItem, type Projection, type Suggestion } from '../api'
import { currentMonth, formatCurrency, formatMonth, formatMonthSpan, formatShortMonth, shiftMonth } from '../format'
import { useConnections } from '../items/connections'
import { useRouter } from '../router/router'
import * as List from '../ui/List'
import { MonthHeader } from '../ui/MonthHeader'
import { useApi } from '../useApi'
import { CardRow, NoCards } from './BillCards'
import { AddManualItemDialog, EditManualItemDialog } from './ManualItemDialogs'
import styles from './ProjectionPage.module.css'

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

function ProjectionTotal({ projection }: { projection: Projection }) {
  const open = projection.bills.cards.some((card) => card.status === 'open' && card.amount > 0)
  return (
    <div className={styles.total}>
      <p className={styles.totalLabel}>Saídas previstas</p>
      <p className={styles.totalValue}>{formatCurrency(projection.total)}</p>
      <ul className={styles.facts}>
        <li>
          Faturas <strong>{formatCurrency(projection.bills.total)}</strong>
        </li>
        <li>
          Lançamentos <strong>{formatCurrency(projection.manual.total)}</strong>
        </li>
        {open && <li>Faturas abertas ainda podem subir até o fechamento.</li>}
      </ul>
    </div>
  )
}

function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  const id = `section-${title.toLowerCase().replace(/\W+/g, '-')}`
  return (
    <section className={styles.section} aria-labelledby={id}>
      <div className={styles.sectionHeader}>
        <h3 id={id} className={styles.sectionTitle}>
          {title}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  )
}

function ManualItemRow({ item, onEdit, onRemove }: { item: ManualItem; onEdit: () => void; onRemove: () => void }) {
  return (
    <List.Item>
      <List.Avatar>{item.kind === 'monthly' ? <SyncIcon size={16} /> : <NoteIcon size={16} />}</List.Avatar>
      <List.Body>
        <List.Name>{item.label}</List.Name>
        <List.Meta>
          <span>{item.kind === 'monthly' ? `Todo mês desde ${formatMonth(item.month)}` : 'Só neste mês'}</span>
        </List.Meta>
      </List.Body>
      <List.Trailing>
        <List.Amount>{formatCurrency(item.amount)}</List.Amount>
      </List.Trailing>
      <ActionMenu>
        <ActionMenu.Anchor>
          <IconButton icon={KebabHorizontalIcon} variant="invisible" aria-label={`Ações de ${item.label}`} />
        </ActionMenu.Anchor>
        <ActionMenu.Overlay align="end">
          <ActionList>
            <ActionList.Item onSelect={onEdit}>
              <ActionList.LeadingVisual>
                <PencilIcon />
              </ActionList.LeadingVisual>
              Editar
            </ActionList.Item>
            <ActionList.Divider />
            <ActionList.Item variant="danger" onSelect={onRemove}>
              <ActionList.LeadingVisual>
                <TrashIcon />
              </ActionList.LeadingVisual>
              Remover
            </ActionList.Item>
          </ActionList>
        </ActionMenu.Overlay>
      </ActionMenu>
    </List.Item>
  )
}

function SuggestionIcon({ documentType }: { documentType: Suggestion['documentType'] }) {
  if (documentType === 'CPF') return <PersonIcon size={16} />
  if (documentType === 'CNPJ') return <OrganizationIcon size={16} />
  return <NoteIcon size={16} />
}

function SuggestionRow({ suggestion, onAdd, onDismiss }: { suggestion: Suggestion; onAdd: () => void; onDismiss: () => void }) {
  const amounts = suggestion.monthly.map((m) => `${formatShortMonth(m.month)} ${formatCurrency(m.amount)}`).join(' · ')
  return (
    <List.Item>
      <List.Avatar>
        <SuggestionIcon documentType={suggestion.documentType} />
      </List.Avatar>
      <List.Body>
        <List.Name>{suggestion.name}</List.Name>
        <List.Meta>
          <span>{amounts}</span>
        </List.Meta>
        {/* Actions live under the details, not beside them, so the name keeps the full width on a phone. */}
        <div className={styles.suggestionActions}>
          <Button size="small" leadingVisual={PlusIcon} onClick={onAdd}>
            Adicionar
          </Button>
          <IconButton size="small" icon={XIcon} variant="invisible" aria-label={`Dispensar ${suggestion.name}`} onClick={onDismiss} />
        </div>
      </List.Body>
      <List.Trailing>
        <List.Amount>{formatCurrency(suggestion.suggestedAmount)}</List.Amount>
        <List.Muted>por mês</List.Muted>
      </List.Trailing>
    </List.Item>
  )
}

function ProjectionSkeleton() {
  return (
    <Stack gap="normal" aria-busy="true" aria-label="Carregando projeção">
      <SkeletonBox width="14rem" height="var(--base-size-40)" />
      <List.Root>
        {[0, 1, 2].map((row) => (
          <List.Item key={row}>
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

type DialogState =
  | { kind: 'add'; suggestion?: Suggestion }
  | { kind: 'edit'; item: ManualItem }
  | null

/** Outflows expected in a month: card bills plus expenses typed by hand, with recurring Pix as suggestions. */
export function ProjectionPage() {
  const {
    state: { query },
    actions: { setQuery },
  } = useRouter()
  const {
    state: { items },
  } = useConnections()
  const confirm = useConfirm()
  const [version, setVersion] = useState(0)
  const [dialog, setDialog] = useState<DialogState>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const reload = () => setVersion((v) => v + 1)

  const requested = query.get('mes')
  const month = requested && MONTH.test(requested) ? requested : shiftMonth(currentMonth(), 1)
  const connectionsKey = items ? items.map((item) => item.id).join('|') : null

  const projection = useApi(connectionsKey === null ? null : `projection|${month}|${connectionsKey}|${version}`, () =>
    api.projection(month),
  )
  const suggestions = useApi(connectionsKey === null ? null : `suggestions|${connectionsKey}|${version}`, api.suggestions)

  async function remove(item: ManualItem) {
    const confirmed = await confirm({
      title: `Remover ${item.label}?`,
      content:
        item.kind === 'monthly'
          ? 'O lançamento sai de todos os meses da projeção.'
          : `O lançamento sai da projeção de ${formatMonth(item.month)}.`,
      confirmButtonContent: 'Remover',
      cancelButtonContent: 'Cancelar',
      confirmButtonType: 'danger',
    })
    if (!confirmed) return
    try {
      await api.deleteManualItem(item.id)
      reload()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err))
    }
  }

  async function dismiss(suggestion: Suggestion) {
    try {
      await api.dismissSuggestion(suggestion.key)
      reload()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err))
    }
  }

  const data = projection.data
  const pendingSuggestions = suggestions.data?.suggestions ?? []

  return (
    <section aria-labelledby="projection-heading">
      <Stack gap="spacious">
        <Stack gap="normal">
          <MonthHeader id="projection-heading" month={month} fallback="Projeção" onChange={(next) => setQuery({ mes: next })} />
          {projection.error && <Banner variant="critical" title="Não foi possível montar a projeção" description={projection.error} />}
          {actionError && <Banner variant="critical" title="Erro" description={actionError} onDismiss={() => setActionError(null)} />}
          {data?.bills.errors.map((failure) => (
            <Banner
              key={failure.itemId}
              variant="warning"
              title={`${failure.itemLabel} ficou de fora`}
              description={`${failure.message}. O total não inclui os cartões dela.`}
            />
          ))}
          {!data && !projection.error && <ProjectionSkeleton />}
          {data && <ProjectionTotal projection={data} />}
        </Stack>

        {data && (
          <Section title="Faturas dos cartões" aside={<span className={styles.sectionTotal}>{formatCurrency(data.bills.total)}</span>}>
            {data.bills.cards.length === 0 ? (
              <NoCards />
            ) : (
              <List.Root>
                {data.bills.cards.map((card) => (
                  <CardRow key={card.accountId} card={card} />
                ))}
              </List.Root>
            )}
          </Section>
        )}

        {data && (
          <Section
            title="Lançamentos"
            aside={
              <Button size="small" leadingVisual={PlusIcon} onClick={() => setDialog({ kind: 'add' })}>
                Adicionar lançamento
              </Button>
            }
          >
            {data.manual.items.length === 0 ? (
              <p className={styles.caption}>
                Nenhum lançamento em {formatMonth(month)}. Use para gastos fora do cartão, como aluguel ou escola.
              </p>
            ) : (
              <List.Root>
                {data.manual.items.map((item) => (
                  <ManualItemRow
                    key={item.id}
                    item={item}
                    onEdit={() => setDialog({ kind: 'edit', item })}
                    onRemove={() => remove(item)}
                  />
                ))}
              </List.Root>
            )}
          </Section>
        )}

        {data && pendingSuggestions.length > 0 && suggestions.data && (
          <Section title="Sugestões de recorrentes">
            <p className={styles.caption}>
              Pix para o mesmo destinatário em todos os meses de {formatMonthSpan(suggestions.data.from, suggestions.data.to)}
              . O valor sugerido é a mediana mensal.
            </p>
            <List.Root>
              {pendingSuggestions.map((suggestion) => (
                <SuggestionRow
                  key={suggestion.key}
                  suggestion={suggestion}
                  onAdd={() => setDialog({ kind: 'add', suggestion })}
                  onDismiss={() => dismiss(suggestion)}
                />
              ))}
            </List.Root>
          </Section>
        )}
      </Stack>

      {dialog?.kind === 'add' && (
        <AddManualItemDialog month={month} suggestion={dialog.suggestion} onClose={() => setDialog(null)} onSaved={reload} />
      )}
      {dialog?.kind === 'edit' && <EditManualItemDialog item={dialog.item} onClose={() => setDialog(null)} onSaved={reload} />}
      {suggestions.error && (
        <Banner variant="warning" title="Sugestões indisponíveis" description={suggestions.error} />
      )}
    </section>
  )
}
