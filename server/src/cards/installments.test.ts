import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { cleanInstallmentDescription, groupInstallments, type InstallmentTransactionInput } from './installments.js'

const installment = (
  number: number,
  total: number,
  amount: number,
  options: { billed?: boolean; month?: string; purchaseDate?: string; description?: string } = {},
): InstallmentTransactionInput =>
  ({
    amount,
    type: 'DEBIT',
    description: options.description ?? `SUPLEY LABORATORIO ${String(number).padStart(2, '0')}/${String(total).padStart(2, '0')}`,
    creditCardMetadata: {
      installmentNumber: number,
      totalInstallments: total,
      purchaseDate: new Date(options.purchaseDate ?? '2026-09-12T10:00:00Z'),
      billId: options.billed ? `bill-${number}` : undefined,
      billForecastDate: options.month,
    },
  }) as InstallmentTransactionInput

describe('groupInstallments', () => {
  it('splits paid (billed) and remaining installments, even when the first one differs by a cent', () => {
    const [purchase] = groupInstallments([
      installment(1, 3, 108.08, { billed: true, month: '2026-10' }),
      installment(2, 3, 108.07, { billed: true, month: '2026-11' }),
      installment(3, 3, 108.07, { month: '2026-12' }),
    ])

    assert.deepEqual(
      [purchase!.paidCount, purchase!.remainingCount, purchase!.paidAmount, purchase!.remainingAmount, purchase!.totalAmount],
      [2, 1, 216.15, 108.07, 324.22],
    )
    assert.deepEqual([purchase!.nextMonth, purchase!.lastMonth], ['2026-12', '2026-12'])
    assert.equal(purchase!.description, 'Supley Laboratorio')
  })

  it('assumes installments older than the fetched window were paid at the regular value', () => {
    const [purchase] = groupInstallments([
      installment(11, 12, 236.08, { month: '2027-06' }),
      installment(12, 12, 236.08, { month: '2027-07' }),
    ])

    assert.equal(purchase!.paidCount, 10)
    assert.equal(purchase!.paidAmount, 2360.8)
    assert.equal(purchase!.remainingAmount, 472.16)
    assert.equal(purchase!.lastMonth, '2027-07')
  })

  it('keeps purchases with the same amount apart when they were made at different times', () => {
    const purchases = groupInstallments([
      installment(1, 2, 37.5, { purchaseDate: '2026-11-07T10:00:00Z' }),
      installment(1, 2, 37.5, { purchaseDate: '2026-11-07T18:00:00Z' }),
    ])

    assert.equal(purchases.length, 2)
  })

  it('merges one purchase whose installments come with different purchase dates (Itaú annual fee)', () => {
    const fee = { description: 'ANUIDADE DIFERENCI' }
    const purchases = groupInstallments([
      installment(7, 12, 15.99, { ...fee, purchaseDate: '2026-10-31T00:00:00Z', month: '2026-12' }),
      installment(8, 12, 15.99, { ...fee, purchaseDate: '2026-05-03T00:00:00Z', month: '2027-01' }),
      installment(12, 12, 15.99, { ...fee, purchaseDate: '2026-05-03T00:00:00Z', month: '2027-05' }),
    ])

    assert.equal(purchases.length, 1)
    assert.deepEqual([purchases[0]!.remainingCount, purchases[0]!.nextMonth, purchases[0]!.lastMonth], [3, '2026-12', '2027-05'])
  })

  it('does not merge different purchases that share description and amount but overlap installments', () => {
    const purchases = groupInstallments([
      installment(1, 2, 37.5, { purchaseDate: '2026-11-07T10:00:00Z', description: 'SLAP' }),
      installment(1, 2, 37.5, { purchaseDate: '2026-11-08T10:00:00Z', description: 'SLAP' }),
    ])

    assert.equal(purchases.length, 2)
  })

  it('ignores single-payment purchases and refunds', () => {
    const refund = { ...installment(1, 3, -50), type: 'CREDIT' } as InstallmentTransactionInput

    assert.deepEqual(groupInstallments([installment(1, 1, 99), refund]), [])
  })
})

describe('cleanInstallmentDescription', () => {
  it('drops the installment suffix in its common shapes', () => {
    assert.equal(cleanInstallmentDescription('MAGAZINE LUIZA 03/10'), 'Magazine Luiza')
    assert.equal(cleanInstallmentDescription('Loja X - Parcela 3/12'), 'Loja X')
    assert.equal(cleanInstallmentDescription('LOJA Y PARC 02 DE 05'), 'Loja Y')
    assert.equal(cleanInstallmentDescription('MERCADOLIVRE*MERC'), 'Mercadolivre*Merc')
  })
})
