import { KebabHorizontalIcon, PencilIcon, PlugIcon, TrashIcon } from '@primer/octicons-react'
import { ActionList, ActionMenu, IconButton, Label, RelativeTime, SkeletonBox } from '@primer/react'
import type { Item } from '../api'
import styles from './ConnectionList.module.css'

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
    <ul className={styles.list}>
      {items.map((item) => (
        <li key={item.id} className={styles.row}>
          <span className={styles.avatar} aria-hidden="true">
            <PlugIcon size={16} />
          </span>
          <div className={styles.body}>
            <div className={styles.title}>
              <span className={styles.name}>{item.label}</span>
              {item.status !== 'UPDATED' && (
                <Label variant={item.status === 'UPDATING' ? 'accent' : 'attention'}>
                  {statusLabels[item.status] ?? item.status}
                </Label>
              )}
            </div>
            <div className={styles.meta}>
              <span>
                {item.lastUpdatedAt ? (
                  <>
                    Sincronizada <RelativeTime date={new Date(item.lastUpdatedAt)} />
                  </>
                ) : (
                  'Nunca sincronizada'
                )}
              </span>
              <span className={styles.id} title={item.id}>
                {item.id.slice(0, 8)}
              </span>
            </div>
          </div>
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
        </li>
      ))}
    </ul>
  )
}

export function ConnectionListSkeleton() {
  return (
    <ul className={styles.list} aria-busy="true" aria-label="Carregando conexões">
      {[0, 1, 2].map((key) => (
        <li key={key} className={styles.row}>
          <SkeletonBox width="var(--base-size-32)" height="var(--base-size-32)" />
          <div className={styles.body}>
            <SkeletonBox width="40%" height="var(--base-size-16)" />
            <SkeletonBox width="25%" height="var(--base-size-12)" />
          </div>
        </li>
      ))}
    </ul>
  )
}
