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
]
