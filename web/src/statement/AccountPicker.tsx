import { ActionList, ActionMenu } from '@primer/react'
import type { CheckingAccount } from '../api'
import { formatCurrency } from '../format'

type Props = {
  accounts: CheckingAccount[]
  selected: CheckingAccount
  onChange: (accountId: string) => void
}

export function AccountPicker({ accounts, selected, onChange }: Props) {
  return (
    <ActionMenu>
      <ActionMenu.Button aria-label={`Conta: ${selected.itemLabel}`}>{selected.itemLabel}</ActionMenu.Button>
      <ActionMenu.Overlay align="end">
        <ActionList selectionVariant="single" aria-label="Contas correntes">
          {accounts.map((account) => (
            <ActionList.Item
              key={account.id}
              selected={account.id === selected.id}
              onSelect={() => onChange(account.id)}
            >
              {account.itemLabel}
              <ActionList.Description variant="block">Saldo {formatCurrency(account.balance)}</ActionList.Description>
            </ActionList.Item>
          ))}
        </ActionList>
      </ActionMenu.Overlay>
    </ActionMenu>
  )
}
