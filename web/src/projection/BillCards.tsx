import { CreditCardIcon } from '@primer/octicons-react'
import { Label } from '@primer/react'
import { Blankslate } from '@primer/react/experimental'
import type { CardSummary } from '../api'
import { formatCurrency, formatDay } from '../format'
import { paths, useRouter } from '../router/router'
import * as List from '../ui/List'

const statusLabel: Record<CardSummary['status'], { text: string; variant: 'success' | 'attention' | 'secondary' }> = {
  paid: { text: 'Paga', variant: 'success' },
  due: { text: 'Em aberto', variant: 'attention' },
  open: { text: 'Prevista', variant: 'secondary' },
}

function dueText(card: CardSummary) {
  if (!card.dueDate) return 'Vencimento desconhecido'
  return `Vence ${formatDay(card.dueDate)}${card.dueDateEstimated ? ' (estimado)' : ''}`
}

export function CardRow({ card }: { card: CardSummary }) {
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


export function NoCards() {
  const {
    actions: { navigate },
  } = useRouter()
  return (
    <Blankslate border spacious>
      <Blankslate.Visual>
        <CreditCardIcon size={24} />
      </Blankslate.Visual>
      <Blankslate.Heading as="h3">Nenhum cartão para mostrar</Blankslate.Heading>
      <Blankslate.Description>
        Os cartões vêm das suas conexões do MeuPluggy. Cadastre uma conexão para ver as faturas aqui.
      </Blankslate.Description>
      <Blankslate.PrimaryAction onClick={() => navigate(paths.connections)}>Ir para Conexões</Blankslate.PrimaryAction>
    </Blankslate>
  )
}

