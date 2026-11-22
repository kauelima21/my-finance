import { ChevronLeftIcon, ChevronRightIcon } from '@primer/octicons-react'
import { ButtonGroup, Heading, IconButton, Stack } from '@primer/react'
import type { ReactNode } from 'react'
import { formatMonth, shiftMonth } from '../format'
import { MonthPicker } from './MonthPicker'

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

type Props = {
  id: string
  /** `null` while the month is still unknown; `fallback` is shown instead. */
  month: string | null
  fallback: string
  onChange: (month: string) => void
  /** Extra controls placed before the month arrows (e.g. an account picker). */
  children?: ReactNode
}

/** The month is the page title; controls sit apart on the right so they never shift as the name changes. */
export function MonthHeader({ id, month, fallback, onChange, children }: Props) {
  return (
    <Stack direction="horizontal" justify="space-between" align="center" gap="normal" wrap="wrap">
      <Heading as="h2" variant="medium" id={id} aria-live="polite">
        {month ? capitalize(formatMonth(month)) : fallback}
      </Heading>
      <Stack direction="horizontal" gap="condensed" align="center">
        {children}
        {month && (
          <ButtonGroup>
            <IconButton icon={ChevronLeftIcon} aria-label="Mês anterior" onClick={() => onChange(shiftMonth(month, -1))} />
            <MonthPicker month={month} onChange={onChange} />
            <IconButton icon={ChevronRightIcon} aria-label="Próximo mês" onClick={() => onChange(shiftMonth(month, 1))} />
          </ButtonGroup>
        )}
      </Stack>
    </Stack>
  )
}
