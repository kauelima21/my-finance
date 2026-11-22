import { addMonths, monthOf, type Month } from '../cards/billing.js'
import { buildSummary, type CardSummary } from '../cards/summary.js'
import { NotFoundError } from '../http/errors.js'
import type { RecurringPayee } from '../statement/analysis.js'
import { getRecurringPayees } from '../statement/service.js'
import * as repository from './repository.js'
import type { ManualItem, ManualItemKind } from './repository.js'

const round = (value: number) => Math.round(value * 100) / 100

export type Projection = {
  month: Month
  total: number
  bills: { total: number; cards: CardSummary[]; errors: { itemId: string; itemLabel: string; message: string }[] }
  manual: { total: number; items: ManualItem[] }
}

/** What will leave in `month`: every card bill for that month plus the manual items that apply to it. */
export async function getProjection(month: Month): Promise<Projection> {
  const summary = await buildSummary(month)
  const items = repository.itemsForMonth(month)
  const manualTotal = round(items.reduce((sum, item) => sum + item.amount, 0))
  return {
    month,
    total: round(summary.total + manualTotal),
    bills: { total: summary.total, cards: summary.cards, errors: summary.errors },
    manual: { total: manualTotal, items },
  }
}

/** Recurring-payee window: the last 3 complete months, so a payment due late in the month is not missed. */
const SUGGESTION_MONTHS = 3

export async function getSuggestions(): Promise<{ from: Month; to: Month; suggestions: RecurringPayee[] }> {
  const current = monthOf(new Date())
  const months = Array.from({ length: SUGGESTION_MONTHS }, (_, index) => addMonths(current, index - SUGGESTION_MONTHS))
  const handled = repository.handledPayeeKeys()
  const suggestions = (await getRecurringPayees(months)).filter((payee) => !handled.has(payee.key))
  return { from: months[0]!, to: months.at(-1)!, suggestions }
}

export function createManualItem(input: {
  label: string
  amount: number
  kind: ManualItemKind
  month: Month
  payeeKey?: string
}): ManualItem {
  return repository.createManualItem({ ...input, amount: round(input.amount), payeeKey: input.payeeKey ?? null })
}

export function updateManualItem(id: number, changes: { label?: string; amount?: number }): ManualItem {
  const item = repository.updateManualItem(id, {
    ...changes,
    amount: changes.amount === undefined ? undefined : round(changes.amount),
  })
  if (!item) throw new NotFoundError('Lançamento não encontrado')
  return item
}

export function deleteManualItem(id: number): void {
  if (!repository.deleteManualItem(id)) throw new NotFoundError('Lançamento não encontrado')
}

export const dismissSuggestion = repository.dismissSuggestion
