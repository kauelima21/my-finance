import { Dialog, FormControl, Stack, TextInput } from '@primer/react'
import { useRef, useState, type FormEvent } from 'react'
import { api } from '../api'
import { useConnections } from './connections'

type Props = { onClose: () => void }

const FORM_ID = 'add-item-form'

export function AddItemDialog({ onClose }: Props) {
  const { actions } = useConnections()
  const [id, setId] = useState('')
  const [label, setLabel] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const idRef = useRef<HTMLInputElement>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!id.trim() || saving) return
    setSaving(true)
    setError(null)
    try {
      actions.save(await api.createItem({ id: id.trim(), label: label.trim() || undefined }))
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setSaving(false)
      idRef.current?.focus()
    }
  }

  return (
    <Dialog
      title="Adicionar conexão"
      subtitle="Conecte um item do MeuPluggy pelo ID dele."
      onClose={onClose}
      initialFocusRef={idRef}
      footerButtons={[
        { buttonType: 'default', content: 'Cancelar', onClick: onClose },
        { buttonType: 'primary', content: 'Adicionar', type: 'submit', form: FORM_ID, loading: saving, disabled: !id.trim() },
      ]}
    >
      <form id={FORM_ID} onSubmit={submit}>
        <Stack gap="normal">
          <FormControl required>
            <FormControl.Label>ID do item</FormControl.Label>
            <TextInput
              ref={idRef}
              value={id}
              onChange={(e) => setId(e.target.value)}
              placeholder="00000000-0000-0000-0000-000000000000"
              monospace
              block
              validationStatus={error ? 'error' : undefined}
            />
            {error ? (
              <FormControl.Validation variant="error">{error}</FormControl.Validation>
            ) : (
              <FormControl.Caption>Está no dashboard da Pluggy, na conexão MeuPluggy.</FormControl.Caption>
            )}
          </FormControl>
          <FormControl>
            <FormControl.Label>Nome</FormControl.Label>
            <TextInput value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Ex.: Nubank" block />
            <FormControl.Caption>Opcional. Se ficar vazio, usamos o nome da conta corrente.</FormControl.Caption>
          </FormControl>
        </Stack>
      </form>
    </Dialog>
  )
}
