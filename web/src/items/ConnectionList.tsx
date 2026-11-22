import { KebabHorizontalIcon, PencilIcon, PlugIcon, TrashIcon } from '@primer/octicons-react'
import { ActionList, ActionMenu, IconButton, Label, RelativeTime, SkeletonBox } from '@primer/react'
import type { Item } from '../api'
import * as List from '../ui/List'

// Pluggy item statuses that need the user's attention. UPDATED is the healthy state and shows nothing.
const statusLabels: Record<string, string> = {
  UPDATING: 'Atualizando',
  OUTDATED: 'Desatualizada',
  LOGIN_ERROR: 'Erro de login',
  WAITING_USER_INPUT: 'Aguardando você',
}

type Props = {
  items: Item[]
  onRename: (item: Item) => void
  onRemove: (item: Item) => void
}

export function ConnectionList({ items, onRename, onRemove }: Props) {
  return (
    <List.Root>
      {items.map((item) => (
        <List.Item key={item.id}>
          <List.Avatar>
            <PlugIcon size={16} />
          </List.Avatar>
          <List.Body>
            <List.Title>
              <List.Name>{item.label}</List.Name>
              {item.status !== 'UPDATED' && (
                <Label variant={item.status === 'UPDATING' ? 'accent' : 'attention'}>
                  {statusLabels[item.status] ?? item.status}
                </Label>
              )}
            </List.Title>
            <List.Meta>
              <span>
                {item.lastUpdatedAt ? (
                  <>
                    Sincronizada <RelativeTime date={new Date(item.lastUpdatedAt)} />
                  </>
                ) : (
                  'Nunca sincronizada'
                )}
              </span>
              <List.Code title={item.id}>{item.id.slice(0, 8)}</List.Code>
            </List.Meta>
          </List.Body>
          <ActionMenu>
            <ActionMenu.Anchor>
              <IconButton icon={KebabHorizontalIcon} variant="invisible" aria-label={`Ações de ${item.label}`} />
            </ActionMenu.Anchor>
            <ActionMenu.Overlay align="end">
              <ActionList>
                <ActionList.Item onSelect={() => onRename(item)}>
                  <ActionList.LeadingVisual>
                    <PencilIcon />
                  </ActionList.LeadingVisual>
                  Renomear
                </ActionList.Item>
                <ActionList.Divider />
                <ActionList.Item variant="danger" onSelect={() => onRemove(item)}>
                  <ActionList.LeadingVisual>
                    <TrashIcon />
                  </ActionList.LeadingVisual>
                  Remover
                </ActionList.Item>
              </ActionList>
            </ActionMenu.Overlay>
          </ActionMenu>
        </List.Item>
      ))}
    </List.Root>
  )
}

export function ConnectionListSkeleton() {
  return (
    <List.Root aria-busy="true" aria-label="Carregando conexões">
      {[0, 1, 2].map((key) => (
        <List.Item key={key}>
          <SkeletonBox width="var(--base-size-32)" height="var(--base-size-32)" />
          <List.Body>
            <SkeletonBox width="40%" height="var(--base-size-16)" />
            <SkeletonBox width="25%" height="var(--base-size-12)" />
          </List.Body>
        </List.Item>
      ))}
    </List.Root>
  )
}
