import { PlugIcon, PlusIcon } from '@primer/octicons-react'
import { Banner, Button, CounterLabel, Heading, Stack, Text, useConfirm } from '@primer/react'
import { Blankslate } from '@primer/react/experimental'
import { useEffect, useState } from 'react'
import { api, type Item } from '../api'
import { AddItemDialog } from './AddItemDialog'
import { ConnectionList, ConnectionListSkeleton } from './ConnectionList'
import { RenameItemDialog } from './RenameItemDialog'

const byLabel = (a: Item, b: Item) => a.label.localeCompare(b.label, 'pt-BR')

export function ItemsPanel() {
  const [items, setItems] = useState<Item[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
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

  const hasItems = items !== null && items.length > 0

  return (
    <section aria-labelledby="connections-heading">
      <Stack gap="normal">
        <Stack direction="horizontal" justify="space-between" align="end" wrap="wrap" gap="normal">
          <Stack gap="condensed">
            <Stack direction="horizontal" gap="condensed" align="center">
              <Heading as="h2" variant="medium" id="connections-heading">
                Conexões
              </Heading>
              {hasItems && <CounterLabel>{items.length}</CounterLabel>}
            </Stack>
            <Text size="small" style={{ color: 'var(--fgColor-muted)' }}>
              Contas do MeuPluggy que alimentam o painel.
            </Text>
          </Stack>
          {hasItems && (
            <Button variant="primary" leadingVisual={PlusIcon} onClick={() => setAdding(true)}>
              Adicionar conexão
            </Button>
          )}
        </Stack>

        {error && <Banner variant="critical" title="Erro" description={error} onDismiss={() => setError(null)} />}

        {items === null && !error && <ConnectionListSkeleton />}

        {items?.length === 0 && (
          <Blankslate border spacious>
            <Blankslate.Visual>
              <PlugIcon size={24} />
            </Blankslate.Visual>
            <Blankslate.Heading>Nenhuma conexão ainda</Blankslate.Heading>
            <Blankslate.Description>
              Adicione o ID de um item do MeuPluggy para começar a acompanhar suas faturas.
            </Blankslate.Description>
            <Blankslate.PrimaryAction onClick={() => setAdding(true)}>Adicionar conexão</Blankslate.PrimaryAction>
          </Blankslate>
        )}

        {hasItems && <ConnectionList items={items} onRename={setRenaming} onRemove={remove} />}
      </Stack>

      {adding && <AddItemDialog onClose={() => setAdding(false)} onAdded={upsert} />}
      {renaming && <RenameItemDialog item={renaming} onClose={() => setRenaming(null)} onRenamed={upsert} />}
    </section>
  )
}
