import { PlugIcon, PlusIcon } from '@primer/octicons-react'
import { Banner, Button, CounterLabel, Heading, Stack, Text, useConfirm } from '@primer/react'
import { Blankslate } from '@primer/react/experimental'
import { useState } from 'react'
import type { Item } from '../api'
import { AddItemDialog } from './AddItemDialog'
import { ConnectionList, ConnectionListSkeleton } from './ConnectionList'
import { useConnections } from './connections'
import { RenameItemDialog } from './RenameItemDialog'

export function ItemsPanel() {
  const {
    state: { items, error },
    actions,
  } = useConnections()
  const [adding, setAdding] = useState(false)
  const [renaming, setRenaming] = useState<Item | null>(null)
  const confirm = useConfirm()

  async function confirmRemove(item: Item) {
    const confirmed = await confirm({
      title: `Remover ${item.label}?`,
      content: 'A conexão sai só deste app. No MeuPluggy e na Pluggy ela continua ativa.',
      confirmButtonContent: 'Remover',
      cancelButtonContent: 'Cancelar',
      confirmButtonType: 'danger',
    })
    if (confirmed) await actions.remove(item)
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

        {error && <Banner variant="critical" title="Erro" description={error} onDismiss={actions.dismissError} />}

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

        {hasItems && <ConnectionList items={items} onRename={setRenaming} onRemove={confirmRemove} />}
      </Stack>

      {adding && <AddItemDialog onClose={() => setAdding(false)} />}
      {renaming && <RenameItemDialog item={renaming} onClose={() => setRenaming(null)} />}
    </section>
  )
}
