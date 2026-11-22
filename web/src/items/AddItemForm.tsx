import { Button, FormControl, Stack, TextInput } from '@primer/react'
import { useState, type FormEvent } from 'react'
import { api, type Item } from '../api'

type Props = { onAdded: (item: Item) => void }

export function AddItemForm({ onAdded }: Props) {
  const [id, setId] = useState('')
  const [label, setLabel] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const item = await api.createItem({ id: id.trim(), label: label.trim() || undefined })
      onAdded(item)
      setId('')
      setLabel('')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <Stack gap="normal">
        <Stack direction={{ narrow: 'vertical', regular: 'horizontal' }} gap="normal" align="start">
          <FormControl required>
            <FormControl.Label>ID do item</FormControl.Label>
            <TextInput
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
              <FormControl.Caption>Fica no dashboard da Pluggy, na conexão MeuPluggy.</FormControl.Caption>
            )}
          </FormControl>
          <FormControl>
            <FormControl.Label>Nome</FormControl.Label>
            <TextInput value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Ex.: Nubank" block />
            <FormControl.Caption>Opcional. Padrão: nome da conta corrente.</FormControl.Caption>
          </FormControl>
        </Stack>
        <div>
          <Button type="submit" variant="primary" loading={saving} disabled={!id.trim()}>
            Adicionar conexão
          </Button>
        </div>
      </Stack>
    </form>
  )
}
