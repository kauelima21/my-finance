import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  buildMonthStatement,
  cleanDescription,
  counterpartyOf,
  displayName,
  recurringPayees,
  localDay,
  topPayees,
  type StatementTransactionInput,
} from './analysis.js'

const OWNER = '11122233344'
let seq = 0

const tx = (
  date: string,
  amount: number,
  extra: Partial<StatementTransactionInput> & { receiverDoc?: string; receiverName?: string } = {},
): StatementTransactionInput => {
  const { receiverDoc, receiverName, ...rest } = extra
  return {
    id: `tx-${++seq}`,
    date: new Date(date),
    description: 'Pix enviado FULANO',
    amount,
    type: amount < 0 ? 'DEBIT' : 'CREDIT',
    category: 'Transfer - PIX',
    operationType: 'PIX',
    paymentData: receiverDoc
      ? ({ receiver: { name: receiverName, documentNumber: { type: 'CPF', value: receiverDoc } } } as StatementTransactionInput['paymentData'])
      : undefined,
    merchant: undefined,
    ...rest,
  }
}

describe('counterpartyOf', () => {
  it('groups by the receiver document, ignoring formatting', () => {
    const a = counterpartyOf(tx('2026-11-01T12:00:00Z', -10, { receiverDoc: '999.888.777-66', receiverName: 'Fulano' }))
    const b = counterpartyOf(tx('2026-11-02T12:00:00Z', -10, { receiverDoc: '99988877766', receiverName: 'FULANO' }))

    assert.equal(a.key, b.key)
    assert.equal(a.documentType, 'CPF')
  })

  it('falls back to the merchant CNPJ, then to the description without the operation prefix', () => {
    const merchant = counterpartyOf(
      tx('2026-11-01T12:00:00Z', -10, {
        merchant: { name: 'Mercado', businessName: 'Mercado LTDA', cnpj: '12.345.678/0001-90' },
      }),
    )
    const plain = counterpartyOf(tx('2026-11-01T12:00:00Z', -10, { description: 'Pagamento de VIVO FIXO' }))

    assert.deepEqual([merchant.key, merchant.name, merchant.documentType], ['doc:12345678000190', 'Mercado', 'CNPJ'])
    assert.deepEqual([plain.name, plain.documentType], ['Vivo Fixo', null])
  })
})

describe('cleanDescription', () => {
  it('strips the operation prefix, keeping the original text when nothing follows it', () => {
    assert.equal(cleanDescription('Pix QR Code JOSE DE SOUZA'), 'JOSE DE SOUZA')
    assert.equal(cleanDescription('Pagamento de Pix QR Code JOSE DE SOUZA'), 'JOSE DE SOUZA')
    assert.equal(cleanDescription('Pix enviado'), 'Pix enviado')
  })
})

describe('displayName', () => {
  it('title-cases shouted names and keeps mixed-case ones', () => {
    assert.equal(displayName('ELENITA MARIA DA SILVA LEAL'), 'Elenita Maria da Silva Leal')
    assert.equal(displayName('Rose Mairy Lima da Silva'), 'Rose Mairy Lima da Silva')
    assert.equal(displayName('WILL FINANCEIRA S.A.'), 'Will Financeira S.A.')
    assert.equal(displayName('123'), '123')
  })
})

describe('buildMonthStatement', () => {
  it('uses Brazil time for days and months, signs outflows and totals the month', () => {
    const statement = buildMonthStatement(
      [
        tx('2026-11-01T01:30:00Z', -50), // 31/10 22:30 in São Paulo: previous month
        tx('2026-11-10T15:00:00Z', 1000, { description: 'Salário' }),
        tx('2026-11-10T18:00:00Z', -200),
        tx('2026-11-12T12:00:00Z', 30, { type: 'DEBIT' }), // some feeds send positive debits
      ],
      '2026-11',
    )

    assert.deepEqual(statement.totals, { inflow: 1000, outflow: 230, net: 770 })
    assert.deepEqual(
      statement.days.map((day) => [day.date, day.entries.map((entry) => entry.amount)]),
      [
        ['2026-11-12', [-30]],
        ['2026-11-10', [-200, 1000]],
      ],
    )
    assert.equal(localDay(new Date('2026-11-01T01:30:00Z')), '2026-10-31')
    assert.equal(statement.days[1]!.entries[0]!.time, '15:00')
  })

  it('omits the time of date-only entries, which Pluggy stamps 23:59', () => {
    const statement = buildMonthStatement([tx('2025-12-30T02:59:59Z', -10)], '2025-12')

    assert.equal(statement.days[0]!.entries[0]!.time, null)
  })
})

describe('topPayees', () => {
  const months = ['2026-09', '2026-10', '2026-11']

  it('ranks by total in the window and flags payees present in every month as recurring', () => {
    const transactions = [
      tx('2026-09-05T12:00:00Z', -100, { receiverDoc: '1', receiverName: 'Ana' }),
      tx('2026-10-05T12:00:00Z', -100, { receiverDoc: '1', receiverName: 'Ana' }),
      tx('2026-11-05T12:00:00Z', -100, { receiverDoc: '1', receiverName: 'Ana Souza' }),
      tx('2026-11-06T12:00:00Z', -500, { receiverDoc: '2', receiverName: 'Bruno' }),
      tx('2026-08-06T12:00:00Z', -9999, { receiverDoc: '3', receiverName: 'Fora da janela' }),
      tx('2026-11-07T12:00:00Z', 800, { description: 'Salário' }),
    ]

    const result = topPayees(transactions, months, new Set([OWNER]), 5)

    assert.deepEqual(
      result.map((p) => [p.name, p.total, p.count, p.recurring]),
      [
        ['Bruno', 500, 1, false],
        ['Ana Souza', 300, 3, true],
      ],
    )
  })

  it('leaves out card bill payments and transfers to yourself', () => {
    const transactions = [
      tx('2026-11-05T12:00:00Z', -1361.71, { category: 'Credit card payment', description: 'Pagamento de fatura' }),
      tx('2026-11-05T12:00:00Z', -300, { category: 'Same person transfer' }),
      tx('2026-11-05T12:00:00Z', -200, { receiverDoc: OWNER, receiverName: 'Eu mesmo' }),
      tx('2026-11-05T12:00:00Z', -50, { receiverDoc: '2', receiverName: 'Bruno' }),
    ]

    assert.deepEqual(
      topPayees(transactions, months, new Set([OWNER]), 5).map((p) => p.name),
      ['Bruno'],
    )
  })

  it('recognizes a plain Pix that pays a card bill by matching the bill payment amount and date', () => {
    const transactions = [
      tx('2026-11-06T16:36:00Z', -1234.56, { receiverDoc: '10573521000191', receiverName: 'MERCADO PAGO' }),
      tx('2026-11-20T12:00:00Z', -1234.56, { receiverDoc: '10573521000191', receiverName: 'MERCADO PAGO' }),
    ]
    const billPayments = [{ amount: 1234.56, date: new Date('2026-11-06T00:00:00Z') }]

    const result = topPayees(transactions, months, new Set([OWNER]), 5, billPayments)

    // Only the payment 14 days later (not a bill payment) remains.
    assert.deepEqual(result.map((p) => [p.total, p.count]), [[1234.56, 1]])
  })
})

describe('recurringPayees', () => {
  const months = ['2026-08', '2026-09', '2026-10']

  it('keeps payees paid in every month and suggests the median monthly amount', () => {
    const transactions = [
      tx('2026-08-05T12:00:00Z', -1200, { receiverDoc: '1', receiverName: 'ALUGUEL' }),
      tx('2026-09-05T12:00:00Z', -1200, { receiverDoc: '1', receiverName: 'ALUGUEL' }),
      tx('2026-10-05T12:00:00Z', -1250, { receiverDoc: '1', receiverName: 'ALUGUEL' }),
      // Two payments in one month add up for that month.
      tx('2026-08-10T12:00:00Z', -50, { receiverDoc: '2', receiverName: 'Ana' }),
      tx('2026-08-20T12:00:00Z', -50, { receiverDoc: '2', receiverName: 'Ana' }),
      tx('2026-09-10T12:00:00Z', -300, { receiverDoc: '2', receiverName: 'Ana' }),
      tx('2026-10-10T12:00:00Z', -80, { receiverDoc: '2', receiverName: 'Ana' }),
      // Missing a month: not recurring.
      tx('2026-08-11T12:00:00Z', -999, { receiverDoc: '3', receiverName: 'Bruno' }),
      tx('2026-10-11T12:00:00Z', -999, { receiverDoc: '3', receiverName: 'Bruno' }),
    ]

    const result = recurringPayees(transactions, months, new Set([OWNER]))

    assert.deepEqual(
      result.map((p) => [p.name, p.suggestedAmount, p.monthly.map((m) => m.amount)]),
      [
        ['Aluguel', 1200, [1200, 1200, 1250]],
        ['Ana', 100, [100, 300, 80]],
      ],
    )
  })

  it('never suggests card bill payments or transfers to yourself', () => {
    const bill = (date: string) =>
      tx(date, -1234.56, { receiverDoc: '10573521000191', receiverName: 'MERCADO PAGO' })
    const transactions = [bill('2026-08-06T12:00:00Z'), bill('2026-09-06T12:00:00Z'), bill('2026-10-06T12:00:00Z')]
    const billPayments = transactions.map((t) => ({ amount: 1234.56, date: t.date }))
    const self = months.map((m) => tx(`${m}-07T12:00:00Z`, -100, { receiverDoc: OWNER }))

    assert.deepEqual(recurringPayees([...transactions, ...self], months, new Set([OWNER]), billPayments), [])
  })
})
