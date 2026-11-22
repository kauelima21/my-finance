import type { Statement, StatementEntry } from '../api'
import { methodLabel } from './methods'

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

const amountFormat = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Everything a person might type to find an entry: who, what, how and how much ("1.234,56" and "1234,56"). */
function haystack(entry: StatementEntry): string {
  const amount = amountFormat.format(Math.abs(entry.amount))
  return normalize(
    [entry.counterparty.name, entry.description, methodLabel(entry.operationType) ?? '', amount, amount.replace(/\./g, '')].join(
      ' ',
    ),
  )
}

export type SearchResult = {
  days: Statement['days']
  count: number
  inflow: number
  outflow: number
}

/** Keeps entries matching every word of `query` (accent/case-insensitive) and drops days left empty. */
export function searchStatement(days: Statement['days'], query: string): SearchResult {
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  let count = 0
  let inflow = 0
  let outflow = 0

  const matches = days
    .map((day) => ({
      ...day,
      entries: day.entries.filter((entry) => {
        const text = haystack(entry)
        return terms.every((term) => text.includes(term))
      }),
    }))
    .filter((day) => day.entries.length > 0)

  for (const entry of matches.flatMap((day) => day.entries)) {
    count += 1
    if (entry.amount >= 0) inflow += entry.amount
    else outflow -= entry.amount
  }

  return { days: matches, count, inflow, outflow }
}
