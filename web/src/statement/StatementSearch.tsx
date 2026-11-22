import { SearchIcon, XCircleFillIcon } from '@primer/octicons-react'
import { TextInput } from '@primer/react'
import { formatMonth } from '../format'
import styles from './StatementSearch.module.css'

type Props = {
  month: string
  value: string
  onChange: (value: string) => void
}

export function StatementSearch({ month, value, onChange }: Props) {
  return (
    <TextInput
      type="search"
      className={styles.search}
      block
      leadingVisual={SearchIcon}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => event.key === 'Escape' && value && onChange('')}
      placeholder={`Buscar em ${formatMonth(month)} por nome, valor ou meio`}
      aria-label="Buscar no extrato do mês"
      trailingAction={
        value ? (
          <TextInput.Action onClick={() => onChange('')} icon={XCircleFillIcon} aria-label="Limpar busca" />
        ) : undefined
      }
    />
  )
}
