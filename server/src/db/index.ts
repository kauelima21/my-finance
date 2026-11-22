import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { env } from '../env.js'
import { migrations } from './migrations.js'

const IN_MEMORY = ':memory:'

function openDatabase(location: string) {
  if (location === IN_MEMORY) return new DatabaseSync(IN_MEMORY)
  const path = resolve(location)
  mkdirSync(dirname(path), { recursive: true })
  return new DatabaseSync(path)
}

/** `DATABASE_PATH=:memory:` keeps everything in memory (used by the route tests). */
export const db = openDatabase(env.DATABASE_PATH)
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')

function migrate() {
  const { user_version: current } = db.prepare('PRAGMA user_version').get() as { user_version: number }
  for (let version = current; version < migrations.length; version++) {
    db.exec('BEGIN')
    try {
      db.exec(migrations[version]!)
      db.exec(`PRAGMA user_version = ${version + 1}`)
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
  }
}

migrate()
