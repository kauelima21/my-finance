import { ActionList, ActionMenu } from '@primer/react'

export type FilterOption = { value: string; label: string }

type Props = {
  label: string
  options: FilterOption[]
  /** Must be one of `options`; the first option is the "no filter" default. */
  value: string
  onChange: (value: string) => void
}

/** GitHub-style filter dropdown: the button shows the current choice, the menu is a single-select list. */
export function FilterMenu({ label, options, value, onChange }: Props) {
  const selected = options.find((option) => option.value === value) ?? options[0]!
  // A non-default choice is what is shaping the list: make it readable at a glance.
  const active = selected.value !== options[0]!.value
  return (
    <ActionMenu>
      <ActionMenu.Button size="small" aria-label={`${label}: ${selected.label}`}>
        <span style={{ color: 'var(--fgColor-muted)' }}>{label}:</span>{' '}
        <span style={active ? { color: 'var(--fgColor-accent)' } : undefined}>{selected.label}</span>
      </ActionMenu.Button>
      <ActionMenu.Overlay>
        <ActionList selectionVariant="single" aria-label={label}>
          {options.map((option) => (
            <ActionList.Item
              key={option.value}
              selected={option.value === selected.value}
              onSelect={() => onChange(option.value)}
            >
              {option.label}
            </ActionList.Item>
          ))}
        </ActionList>
      </ActionMenu.Overlay>
    </ActionMenu>
  )
}
