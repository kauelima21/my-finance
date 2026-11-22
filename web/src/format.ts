const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const dayMonth = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' })

export const formatCurrency = (value: number) => currency.format(value)

/** `2026-12` → `dezembro de 2026` */
export const formatMonth = (month: string) => monthName.format(new Date(`${month}-01T00:00:00Z`))

/** `2026-12-06` → `06/12` */
export const formatDay = (date: string) => dayMonth.format(new Date(`${date}T00:00:00Z`))

export function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split('-').map(Number) as [number, number]
  return new Date(Date.UTC(year, m - 1 + delta, 1)).toISOString().slice(0, 7)
}
