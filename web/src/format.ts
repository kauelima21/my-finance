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

const weekdayDay = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const shortMonth = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' })

/** `2026-11-21` → `Sexta-feira, 21 de novembro` */
export function formatWeekday(date: string) {
  const text = weekdayDay.format(new Date(`${date}T00:00:00Z`))
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** `2026-09`, `2026-11` → `set–nov` */
export function formatMonthSpan(from: string, to: string) {
  const name = (month: string) => shortMonth.format(new Date(`${month}-01T00:00:00Z`)).replace('.', '')
  return `${name(from)}–${name(to)}`
}

/** Today's month (`YYYY-MM`) in the browser's time zone. */
export function currentMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

const signed = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', signDisplay: 'exceptZero' })

/** `1000` → `+R$ 1.000,00`, `-30` → `−R$ 30,00` (true minus sign, same width as the plus). */
export const formatSignedCurrency = (value: number) => signed.format(value).replace('-', '\u2212')

const monthYear = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: 'numeric', timeZone: 'UTC' })

/** `2027-07` → `jul/2027` */
export const formatMonthYear = (month: string) =>
  monthYear
    .formatToParts(new Date(`${month}-01T00:00:00Z`))
    .filter((part) => part.type === 'month' || part.type === 'year')
    .map((part) => part.value.replace('.', ''))
    .join('/')

const shortDate = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', timeZone: 'UTC' })

/** `2026-10-12` → `12/10/26` */
export const formatShortDate = (date: string) => shortDate.format(new Date(`${date}T00:00:00Z`))

/** Parses money typed in pt-BR ("1.200,50", "1200.5", "R$ 30") into a number; `null` when it is not a number. */
export function parseAmount(text: string): number | null {
  let clean = text.replace(/[^\d.,-]/g, '')
  if (clean.includes(',')) clean = clean.replace(/\./g, '').replace(',', '.')
  const value = Number(clean)
  return clean && Number.isFinite(value) ? value : null
}

/** Value for an amount input: `1200.5` → `1.200,50`. */
export const amountInput = (value: number) =>
  value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** `2026-08` → `ago` */
export const formatShortMonth = (month: string) =>
  new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`)).replace('.', '')
