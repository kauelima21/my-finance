import { PencilIcon, PlugIcon, TrashIcon } from '@primer/octicons-react'
import { ActionList, Banner, Heading, Label, RelativeTime, Spinner, Stack, Text, useConfirm } from '@primer/react'
import { useEffect, useState } from 'react'
import { api, type Item } from '../api'
import { AddItemForm } from './AddItemForm'
import { RenameItemDialog } from './RenameItemDialog'

const byLabel = (a: Item, b: Item) => a.label.localeCompare(b.label, 'pt-BR')

export function ItemsPanel() {
  const [items, setItems] = useState<Item[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<Item | null>(null)
  const confirm = useConfirm()

  useEffect(() => {
    api
      .listItems()
      .then(setItems)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)))
  }, [])

  function upsert(item: Item) {
    setItems((current) => [...(current ?? []).filter((i) => i.id !== item.id), item].sort(byLabel))
  }

  async function remove(item: Item) {
    const confirmed = await confirm({
      title: `Remover ${item.label}?`,
      content: 'A conexão sai só deste app. No MeuPluggy e na Pluggy ela continua ativa.',
      confirmButtonContent: 'Remover',
      cancelButtonContent: 'Cancelar',
      confirmButtonType: 'danger',
    })
    if (!confirmed) return
    try {
      await api.deleteItem(item.id)
      setItems((current) => (current ?? []).filter((i) => i.id !== item.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <Stack gap="spacious">
      <Stack gap="condensed">
        <Heading as="h2" variant="medium">
          Conexões
        </Heading>
        {error && <Banner variant="critical" title="Erro" description={error} onDismiss={() => setError(null)} />}
        {!items && !error && <Spinner size="medium" />}
        {items?.length === 0 && <Text>Nenhuma conexão cadastrada ainda.</Text>}
        {items && items.length > 0 && (
          <ActionList variant="full" showDividers>
            {items.map((item) => (
              <ActionList.Item key={item.id} onSelect={() => setRenaming(item)}>
                <ActionList.LeadingVisual>
                  <PlugIcon />
                </ActionList.LeadingVisual>
                {item.label}
                <ActionList.Description variant="block">
                  {item.connectorName} ·{' '}
                  {item.lastUpdatedAt ? (
                    <>
                      sincronizado <RelativeTime date={new Date(item.lastUpdatedAt)} />
                    </>
                  ) : (
                    'nunca sincronizado'
                  )}
                </ActionList.Description>
                <ActionList.TrailingVisual>
                  <Label variant={item.status === 'UPDATED' ? 'success' : 'attention'}>{item.status}</Label>
                </ActionList.TrailingVisual>
                <ActionList.TrailingAction label={`Remover ${item.label}`} icon={TrashIcon} onClick={() => remove(item)} />
              </ActionList.Item>
            ))}
          </ActionList>
        )}
        {items && items.length > 0 && (
          <Text size="small">
            <PencilIcon size={12} /> Clique numa conexão para renomear.
          </Text>
        )}
      </Stack>

      <Stack gap="condensed">
        <Heading as="h2" variant="medium">
          Adicionar conexão
        </Heading>
        <AddItemForm onAdded={upsert} />
      </Stack>

      {renaming && <RenameItemDialog item={renaming} onClose={() => setRenaming(null)} onRenamed={upsert} />}
    </Stack>
  )
}
