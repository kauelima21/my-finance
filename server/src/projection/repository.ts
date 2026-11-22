import { db } from '../db/index.js'

export type ManualItemKind = 'monthly' | 'once'

export type ManualItem = {
  id: number
  label: string
  amount: number
  kind: ManualItemKind
  /** Start month for `monthly`, the only month for `once` (`YYYY-MM`). */
  month: string
  /** Set when the item came from a recurring-payee suggestion. */
  payeeKey: string | null
  createdAt: string
}

type Row = {
  id: number
  label: string
  amount: number
  kind: ManualItemKind
  month: string
  payee_key: string | null
  created_at: string
}

const toItem = (row: Row): ManualItem => ({
  id: row.id,
  label: row.label,
  amount: row.amount,
  kind: row.kind,
  month: row.month,
  payeeKey: row.payee_key,
  createdAt: row.created_at,
})

/** Items that count in `month`: one-offs of that month plus monthly items that started on or before it. */
export function itemsForMonth(month: string): ManualItem[] {
  const rows = db
    .prepare(
      `SELECT * FROM manual_items
       WHERE (kind = 'once' AND month = :month) OR (kind = 'monthly' AND month <= :month)
       ORDER BY amount DESC, label COLLATE NOCASE`,
    )
    .all({ month }) as Row[]
  return rows.map(toItem)
}

export function getManualItem(id: number): ManualItem | null {
  const row = db.prepare('SELECT * FROM manual_items WHERE id = ?').get(id) as Row | undefined
  return row ? toItem(row) : null
}

export function createManualItem(input: Omit<ManualItem, 'id' | 'createdAt'>): ManualItem {
  const result = db
    .prepare(
      `INSERT INTO manual_items (label, amount, kind, month, payee_key)
       VALUES (:label, :amount, :kind, :month, :payeeKey)`,
    )
    .run(input)
  return getManualItem(Number(result.lastInsertRowid))!
}

export function updateManualItem(id: number, changes: Partial<Pick<ManualItem, 'label' | 'amount'>>): ManualItem | null {
  const current = getManualItem(id)
  if (!current) return null
  db.prepare('UPDATE manual_items SET label = :label, amount = :amount WHERE id = :id').run({
    id,
    label: changes.label ?? current.label,
    amount: changes.amount ?? current.amount,
  })
  return getManualItem(id)
}

export function deleteManualItem(id: number): boolean {
  return db.prepare('DELETE FROM manual_items WHERE id = ?').run(id).changes > 0
}

/** Payees that already became a manual item or were dismissed: never suggest them again. */
export function handledPayeeKeys(): Set<string> {
  const rows = db
    .prepare(
      `SELECT payee_key AS key FROM manual_items WHERE payee_key IS NOT NULL
       UNION SELECT payee_key AS key FROM dismissed_suggestions`,
    )
    .all() as { key: string }[]
  return new Set(rows.map((row) => row.key))
}

export function dismissSuggestion(payeeKey: string): void {
  db.prepare('INSERT OR IGNORE INTO dismissed_suggestions (payee_key) VALUES (?)').run(payeeKey)
}
