import { Dialog, Stack } from '@primer/react'
import { useRef, useState, type FormEvent } from 'react'
import { api, type ManualItem, type Suggestion } from '../api'
import { amountInput, formatMonth, parseAmount } from '../format'
import { ManualItemFields, RecurrenceField, type ManualItemDraft } from './ManualItemFields'

type Errors = Partial<Record<'label' | 'amount' | 'form', string>>

function validate(draft: ManualItemDraft): { errors: Errors; amount: number | null } {
  const errors: Errors = {}
  if (!draft.label.trim()) errors.label = 'Informe um nome'
  const amount = parseAmount(draft.amount)
  if (amount === null || amount <= 0) errors.amount = 'Informe um valor maior que zero'
  return { errors, amount }
}

const message = (err: unknown) => (err instanceof Error ? err.message : String(err))

function useDraftForm(initial: ManualItemDraft, save: (draft: ManualItemDraft, amount: number) => Promise<void>) {
  const [draft, setDraft] = useState(initial)
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)

  async function submit(event?: FormEvent) {
    event?.preventDefault()
    if (saving) return
    const result = validate(draft)
    setErrors(result.errors)
    if (Object.keys(result.errors).length > 0 || result.amount === null) return
    setSaving(true)
    try {
      await save(draft, result.amount)
    } catch (err) {
      setErrors({ form: message(err) })
      setSaving(false)
    }
  }

  return { draft, setDraft, errors, saving, submit }
}

type AddProps = {
  month: string
  /** Prefills the form from a recurring-payee suggestion and links the item to it. */
  suggestion?: Suggestion
  onClose: () => void
  onSaved: () => void
}

export function AddManualItemDialog({ month, suggestion, onClose, onSaved }: AddProps) {
  const labelRef = useRef<HTMLInputElement>(null)
  const form = useDraftForm(
    {
      label: suggestion?.name ?? '',
      amount: suggestion ? amountInput(suggestion.suggestedAmount) : '',
      kind: 'monthly',
    },
    async (draft, amount) => {
      await api.createManualItem({ label: draft.label.trim(), amount, kind: draft.kind, month, payeeKey: suggestion?.key })
      onSaved()
      onClose()
    },
  )

  return (
    <Dialog
      title="Adicionar lançamento"
      subtitle={suggestion ? 'Sugerido a partir dos seus Pix recorrentes.' : `Gasto previsto para ${formatMonth(month)}.`}
      onClose={onClose}
      initialFocusRef={labelRef}
      footerButtons={[
        { buttonType: 'default', content: 'Cancelar', onClick: onClose },
        { buttonType: 'primary', content: 'Adicionar', type: 'submit', form: 'add-manual-item', loading: form.saving },
      ]}
    >
      <form id="add-manual-item" onSubmit={form.submit}>
        <Stack gap="normal">
          <ManualItemFields draft={form.draft} onChange={form.setDraft} errors={form.errors} labelRef={labelRef} />
          <RecurrenceField draft={form.draft} onChange={form.setDraft} month={month} />
          {form.errors.form && <p role="alert">{form.errors.form}</p>}
        </Stack>
      </form>
    </Dialog>
  )
}

type EditProps = { item: ManualItem; onClose: () => void; onSaved: () => void }

export function EditManualItemDialog({ item, onClose, onSaved }: EditProps) {
  const labelRef = useRef<HTMLInputElement>(null)
  const form = useDraftForm({ label: item.label, amount: amountInput(item.amount), kind: item.kind }, async (draft, amount) => {
    await api.updateManualItem(item.id, { label: draft.label.trim(), amount })
    onSaved()
    onClose()
  })

  return (
    <Dialog
      title="Editar lançamento"
      subtitle={item.kind === 'monthly' ? `Todo mês, desde ${formatMonth(item.month)}.` : `Só em ${formatMonth(item.month)}.`}
      onClose={onClose}
      initialFocusRef={labelRef}
      footerButtons={[
        { buttonType: 'default', content: 'Cancelar', onClick: onClose },
        { buttonType: 'primary', content: 'Salvar', type: 'submit', form: 'edit-manual-item', loading: form.saving },
      ]}
    >
      <form id="edit-manual-item" onSubmit={form.submit}>
        <Stack gap="normal">
          <ManualItemFields draft={form.draft} onChange={form.setDraft} errors={form.errors} labelRef={labelRef} />
          {form.errors.form && <p role="alert">{form.errors.form}</p>}
        </Stack>
      </form>
    </Dialog>
  )
}
