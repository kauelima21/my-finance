import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '@primer/octicons-react'
import { AnchoredOverlay, Button, IconButton } from '@primer/react'
import { useRef, useState } from 'react'
import { currentMonth, formatMonth } from '../format'
import styles from './MonthPicker.module.css'

const MONTHS = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0'))
const shortName = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' })
const label = (month: string) => {
  const name = shortName.format(new Date(`2000-${month}-01T00:00:00Z`)).replace('.', '')
  return name.charAt(0).toUpperCase() + name.slice(1)
}

type Props = {
  month: string
  onChange: (month: string) => void
}

/** Calendar button that opens a year view, to jump straight to an older (or later) month. */
export function MonthPicker({ month, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const [year, setYear] = useState(() => Number(month.slice(0, 4)))
  const selectedRef = useRef<HTMLButtonElement>(null)
  const today = currentMonth()

  function openPicker() {
    setYear(Number(month.slice(0, 4))) // always reopen on the selected month's year
    setOpen(true)
  }

  function pick(next: string) {
    setOpen(false)
    if (next !== month) onChange(next)
  }

  return (
    <AnchoredOverlay
      open={open}
      onOpen={openPicker}
      onClose={() => setOpen(false)}
      align="end"
      focusTrapSettings={{ initialFocusRef: selectedRef }}
      overlayProps={{ role: 'dialog', 'aria-label': 'Escolher mês' }}
      renderAnchor={(anchorProps) => (
        <IconButton
          {...anchorProps}
          aria-haspopup="dialog"
          icon={CalendarIcon}
          aria-label={`Escolher mês (atual: ${formatMonth(month)})`}
        />
      )}
    >
      <div className={styles.panel}>
        <div className={styles.yearNav}>
          <IconButton
            icon={ChevronLeftIcon}
            variant="invisible"
            size="small"
            aria-label="Ano anterior"
            onClick={() => setYear(year - 1)}
          />
          <span className={styles.year} aria-live="polite">
            {year}
          </span>
          <IconButton
            icon={ChevronRightIcon}
            variant="invisible"
            size="small"
            aria-label="Próximo ano"
            onClick={() => setYear(year + 1)}
          />
        </div>

        <div className={styles.grid}>
          {MONTHS.map((m) => {
            const value = `${year}-${m}`
            const selected = value === month
            return (
              <Button
                key={value}
                ref={selected ? selectedRef : undefined}
                size="small"
                variant={selected ? 'primary' : value === today ? 'default' : 'invisible'}
                aria-pressed={selected}
                aria-current={value === today ? 'date' : undefined}
                aria-label={formatMonth(value)}
                onClick={() => pick(value)}
                block
              >
                {label(m)}
              </Button>
            )
          })}
        </div>

        <Button size="small" variant="invisible" onClick={() => pick(today)} disabled={month === today} block>
          Ir para o mês atual
        </Button>
      </div>
    </AnchoredOverlay>
  )
}
