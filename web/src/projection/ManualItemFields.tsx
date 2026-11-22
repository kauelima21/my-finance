import { FormControl, Radio, RadioGroup, Stack, TextInput } from '@primer/react'
import type { Ref } from 'react'
import type { ManualItem } from '../api'
import { formatMonth } from '../format'

export type ManualItemDraft = { label: string; amount: string; kind: ManualItem['kind'] }

type Props = {
  draft: ManualItemDraft
  onChange: (draft: ManualItemDraft) => void
  errors: Partial<Record<'label' | 'amount', string>>
  labelRef?: Ref<HTMLInputElement>
}

/** Name and amount. Shared by the add and edit dialogs. */
export function ManualItemFields({ draft, onChange, errors, labelRef }: Props) {
  return (
    <Stack gap="normal">
      <FormControl required>
        <FormControl.Label>Nome</FormControl.Label>
        <TextInput
          ref={labelRef}
          value={draft.label}
          onChange={(event) => onChange({ ...draft, label: event.target.value })}
          placeholder="Ex.: Aluguel"
          block
          validationStatus={errors.label ? 'error' : undefined}
        />
        {errors.label && <FormControl.Validation variant="error">{errors.label}</FormControl.Validation>}
      </FormControl>
      <FormControl required>
        <FormControl.Label>Valor</FormControl.Label>
        <TextInput
          value={draft.amount}
          onChange={(event) => onChange({ ...draft, amount: event.target.value })}
          placeholder="0,00"
          inputMode="decimal"
          leadingVisual="R$"
          block
          validationStatus={errors.amount ? 'error' : undefined}
        />
        {errors.amount && <FormControl.Validation variant="error">{errors.amount}</FormControl.Validation>}
      </FormControl>
    </Stack>
  )
}

type RecurrenceProps = Pick<Props, 'draft' | 'onChange'> & {
  /** Month the item is created in; drives the wording of both options. */
  month: string
}

/** Only when creating: an existing item keeps its recurrence (delete and re-add to change it). */
export function RecurrenceField({ draft, onChange, month }: RecurrenceProps) {
  return (
    <RadioGroup name="recurrence" onChange={(value) => value && onChange({ ...draft, kind: value as ManualItem['kind'] })}>
      <RadioGroup.Label>Repetição</RadioGroup.Label>
      <FormControl>
        <Radio value="monthly" checked={draft.kind === 'monthly'} />
        <FormControl.Label>Todo mês, a partir de {formatMonth(month)}</FormControl.Label>
      </FormControl>
      <FormControl>
        <Radio value="once" checked={draft.kind === 'once'} />
        <FormControl.Label>Só em {formatMonth(month)}</FormControl.Label>
      </FormControl>
    </RadioGroup>
  )
}
