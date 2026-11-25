import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { oneTimePurchases, type OneTimeTransactionInput } from './oneTimePurchases.js'

const tx = (
  id: string,
  amount: number,
  options: { type?: 'DEBIT' | 'CREDIT'; month?: string; total?: number; date?: string; description?: string } = {},
): OneTimeTransactionInput =>
  ({
    id,
    amount,
    type: options.type ?? 'DEBIT',
    description: options.description ?? 'MERCADO LIVRE',
    date: new Date(options.date ?? '2026-11-10T12:00:00Z'),
    category: 'Shopping',
    creditCardMetadata: {
      billForecastDate: options.month ?? '2026-12',
      totalInstallments: options.total,
      installmentNumber: options.total ? 1 : undefined,
    },
  }) as OneTimeTransactionInput

describe('oneTimePurchases', () => {
  it('keeps debits without installments on the bill of the month, newest first', () => {
    const result = oneTimePurchases(
      [
        tx('old', 50, { date: '2026-11-02T12:00:00Z' }),
        tx('new', -20.5, { date: '2026-11-20T12:00:00Z', description: 'IFOOD *RESTAURANTE' }),
        tx('single-installment', 30, { total: 1, date: '2026-11-05T12:00:00Z' }),
      ],
      '2026-12',
    )

    assert.deepEqual(
      result.map((p) => [p.id, p.date, p.amount]),
      [
        ['new', '2026-11-20', 20.5],
        ['single-installment', '2026-11-05', 30],
        ['old', '2026-11-02', 50],
      ],
    )
    assert.equal(result[0]!.description, 'Ifood *Restaurante')
  })

  it('leaves out installments, credits and other bill months', () => {
    const result = oneTimePurchases(
      [
        tx('installment', 100, { total: 3 }),
        tx('refund', 40, { type: 'CREDIT' }),
        tx('next-bill', 10, { month: '2027-01' }),
        tx('kept', 15),
      ],
      '2026-12',
    )

    assert.deepEqual(
      result.map((p) => p.id),
      ['kept'],
    )
  })
})
