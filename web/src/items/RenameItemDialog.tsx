import { Dialog, FormControl, TextInput } from '@primer/react'
import { useRef, useState } from 'react'
import { api, type Item } from '../api'

type Props = {
  item: Item
  onClose: () => void
  onRenamed: (item: Item) => void
}

export function RenameItemDialog({ item, onClose, onRenamed }: Props) {
  const [label, setLabel] = useState(item.label)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function save() {
    setSaving(true)
    setError(null)
    try {
      onRenamed(await api.renameItem(item.id, label.trim()))
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setSaving(false)
    }
  }

  return (
    <Dialog
      title="Renomear conexão"
      onClose={onClose}
      initialFocusRef={inputRef}
      footerButtons={[
        { buttonType: 'default', content: 'Cancelar', onClick: onClose },
        { buttonType: 'primary', content: 'Salvar', onClick: save, loading: saving, disabled: !label.trim() },
      ]}
    >
      <FormControl>
        <FormControl.Label>Nome</FormControl.Label>
        <TextInput
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && label.trim() && save()}
          ref={inputRef}
          block
          validationStatus={error ? 'error' : undefined}
        />
        {error && <FormControl.Validation variant="error">{error}</FormControl.Validation>}
      </FormControl>
    </Dialog>
  )
}
