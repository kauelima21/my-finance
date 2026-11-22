import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { addMonths, cardBillForMonth, isBillPayment, type BillInput, type TransactionInput } from './billing.js'

const bill = (dueDate: string, totalAmount: number, paid: number[] = []): BillInput =>
  ({
    id: `bill-${dueDate}`,
    dueDate: new Date(`${dueDate}T00:00:00.000Z`),
    totalAmount,
    minimumPaymentAmount: totalAmount * 0.15,
    payments: paid.map((amount) => ({ amount })),
  }) as BillInput

const tx = (
  amount: number,
  billForecastDate: string | undefined,
  extra: Partial<TransactionInput> & { billId?: string } = {},
): TransactionInput => {
  const { billId, ...rest } = extra
  return {
    amount,
    type: amount < 0 ? 'CREDIT' : 'DEBIT',
    description: 'Compra',
    category: 'Shopping',
    operationType: undefined,
    creditCardMetadata: { billForecastDate, billId },
    ...rest,
  } as TransactionInput
}

describe('cardBillForMonth', () => {
  it('uses the closed bill due in the month and marks it paid when payments cover it', () => {
    const result = cardBillForMonth([bill('2026-11-16', 263.7397, [263.74])], [], '2026-11')

    assert.equal(result.status, 'paid')
    assert.equal(result.amount, 263.74)
    assert.equal(result.dueDate, '2026-11-16')
    assert.equal(result.dueDateEstimated, false)
  })

  it('marks a closed bill as due when payments do not cover it', () => {
    const result = cardBillForMonth([bill('2026-11-10', 1234.56, [500])], [], '2026-11')

    assert.equal(result.status, 'due')
    assert.equal(result.paidAmount, 500)
  })

  it('forecasts an open bill from transactions assigned to the month, ignoring other months and closed bills', () => {
    const transactions = [
      tx(100, '2026-12'),
      tx(50.5, '2026-12'),
      tx(999, '2027-01'),
      tx(70, '2026-12', { billId: 'closed-bill' }),
    ]

    const result = cardBillForMonth([bill('2026-11-16', 263.74)], transactions, '2026-12')

    assert.equal(result.status, 'open')
    assert.equal(result.amount, 150.5)
    assert.equal(result.dueDate, '2026-12-16')
    assert.equal(result.dueDateEstimated, true)
  })

  it('subtracts refunds but ignores the payment of the previous bill', () => {
    const transactions = [
      tx(1308.8, '2026-12'),
      tx(-19.9, '2026-12', { description: 'AmazonPrimeBR', category: 'Digital services', operationType: 'OUTROS' }),
      tx(-1288.9, '2026-12', { description: 'PAGAMENTO COM SALDO', category: 'Transfers', operationType: 'OUTROS' }),
    ]

    const result = cardBillForMonth([], transactions, '2026-12')

    assert.equal(result.amount, 1288.9)
    assert.equal(result.dueDate, null)
  })

  it('clamps the estimated due day to the length of the month', () => {
    const result = cardBillForMonth([bill('2027-01-31', 10)], [], '2027-02')

    assert.equal(result.dueDate, '2027-02-28')
  })
})

describe('isBillPayment', () => {
  it('recognizes payments flagged by operation type, category or description', () => {
    assert.equal(isBillPayment(tx(-10, undefined, { operationType: 'PAGAMENTO_FATURA' })), true)
    assert.equal(isBillPayment(tx(-10, undefined, { category: 'Credit card payment' })), true)
    assert.equal(isBillPayment(tx(-10, undefined, { description: 'Pagamento recebido' })), true)
    assert.equal(isBillPayment(tx(-185, undefined, { description: 'MERCADOLIVRE*AQUASPHERE', operationType: 'ESTORNO' })), false)
    assert.equal(isBillPayment(tx(10, undefined, { description: 'Pagamento recebido' })), false)
  })
})

describe('addMonths', () => {
  it('rolls over year boundaries', () => {
    assert.equal(addMonths('2026-12', 1), '2027-01')
    assert.equal(addMonths('2027-01', -1), '2026-12')
  })
})
