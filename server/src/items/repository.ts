import { db } from '../db/index.js'

export type Item = {
  id: string
  label: string
  connectorName: string
  status: string
  lastUpdatedAt: string | null
  createdAt: string
}

type ItemRow = {
  id: string
  label: string
  connector_name: string
  status: string
  last_updated_at: string | null
  created_at: string
}

const toItem = (row: ItemRow): Item => ({
  id: row.id,
  label: row.label,
  connectorName: row.connector_name,
  status: row.status,
  lastUpdatedAt: row.last_updated_at,
  createdAt: row.created_at,
})

export function listItems(): Item[] {
  const rows = db.prepare('SELECT * FROM items ORDER BY label COLLATE NOCASE').all() as ItemRow[]
  return rows.map(toItem)
}

export function getItem(id: string): Item | null {
  const row = db.prepare('SELECT * FROM items WHERE id = ?').get(id) as ItemRow | undefined
  return row ? toItem(row) : null
}

export function upsertItem(item: Omit<Item, 'createdAt'>): Item {
  db.prepare(
    `INSERT INTO items (id, label, connector_name, status, last_updated_at)
     VALUES (:id, :label, :connectorName, :status, :lastUpdatedAt)
     ON CONFLICT (id) DO UPDATE SET
       label = excluded.label,
       connector_name = excluded.connector_name,
       status = excluded.status,
       last_updated_at = excluded.last_updated_at`,
  ).run(item)
  return getItem(item.id)!
}

export function renameItem(id: string, label: string): Item | null {
  db.prepare('UPDATE items SET label = ? WHERE id = ?').run(label, id)
  return getItem(id)
}

export function deleteItem(id: string): boolean {
  return db.prepare('DELETE FROM items WHERE id = ?').run(id).changes > 0
}
