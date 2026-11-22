import { NotFoundError, UpstreamError } from '../http/errors.js'
import { pluggy } from '../pluggy.js'
import * as repository from './repository.js'
import type { Item } from './repository.js'

export const listItems = repository.listItems

/**
 * Registers an item, or re-syncs it when already stored. Confirms it on Pluggy first so only reachable
 * connections are saved. Without a label, keeps the current one or falls back to the checking account name.
 */
export async function registerItem(input: { id: string; label?: string }): Promise<Item> {
  let remote: Awaited<ReturnType<typeof pluggy.fetchItem>>
  let bankAccounts: Awaited<ReturnType<typeof pluggy.fetchAccounts>>
  try {
    ;[remote, bankAccounts] = await Promise.all([pluggy.fetchItem(input.id), pluggy.fetchAccounts(input.id, 'BANK')])
  } catch (err) {
    throw new UpstreamError('Item não encontrado na Pluggy ou inacessível com estas credenciais', err, 422)
  }

  return repository.upsertItem({
    id: remote.id,
    label:
      input.label ?? repository.getItem(input.id)?.label ?? bankAccounts.results[0]?.name ?? remote.connector.name,
    connectorName: remote.connector.name,
    status: remote.status,
    lastUpdatedAt: remote.lastUpdatedAt ? new Date(remote.lastUpdatedAt).toISOString() : null,
  })
}

export function renameItem(id: string, label: string): Item {
  const item = repository.renameItem(id, label)
  if (!item) throw new NotFoundError('Item não cadastrado')
  return item
}

/** Only forgets the item locally; the connection on Pluggy/MeuPluggy is untouched. */
export function removeItem(id: string): void {
  if (!repository.deleteItem(id)) throw new NotFoundError('Item não cadastrado')
}
