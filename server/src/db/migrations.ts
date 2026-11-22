// Ordered, append-only. Each entry runs once; PRAGMA user_version stores how many have been applied.
export const migrations: string[] = [
  `CREATE TABLE items (
    id TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    connector_name TEXT NOT NULL,
    status TEXT NOT NULL,
    last_updated_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  // Expenses typed by hand for the month projection. `monthly` repeats from `month` on; `once` is only `month`.
  `CREATE TABLE manual_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    label TEXT NOT NULL,
    amount REAL NOT NULL CHECK (amount > 0),
    kind TEXT NOT NULL CHECK (kind IN ('monthly', 'once')),
    month TEXT NOT NULL,
    payee_key TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE TABLE dismissed_suggestions (
    payee_key TEXT PRIMARY KEY,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
]
