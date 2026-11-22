import { ListUnorderedIcon, PlugIcon, StackIcon, TelescopeIcon } from '@primer/octicons-react'
import { IconButton, UnderlineNav } from '@primer/react'
import type { MouseEvent, KeyboardEvent } from 'react'
import { useConnections } from './items/connections'
import { paths, useRouter, type Route } from './router/router'

export function AppNav() {
  const {
    state: { route },
    actions: { navigate },
  } = useRouter()

  // Keep real hrefs (open in new tab still works) but navigate in-app on a plain click.
  const go = (path: string) => (event: MouseEvent | KeyboardEvent) => {
    if ('metaKey' in event && (event.metaKey || event.ctrlKey || event.shiftKey)) return
    event.preventDefault()
    navigate(path)
  }
  const current = (target: Route) => (route === target ? 'page' : undefined)

  return (
    <UnderlineNav aria-label="Seções" variant="flush">
      <UnderlineNav.Item
        href={paths.statement}
        icon={ListUnorderedIcon}
        aria-current={current('statement')}
        onSelect={go(paths.statement)}
      >
        Extrato
      </UnderlineNav.Item>
      <UnderlineNav.Item
        href={paths.projection}
        icon={TelescopeIcon}
        aria-current={current('projection')}
        onSelect={go(paths.projection)}
      >
        Projeção
      </UnderlineNav.Item>
      <UnderlineNav.Item
        href={paths.installments}
        icon={StackIcon}
        aria-current={current('installments')}
        onSelect={go(paths.installments)}
      >
        Parcelamentos
      </UnderlineNav.Item>
    </UnderlineNav>
  )
}

/**
 * Connections are settings, visited rarely: they live in the header instead of a tab, which keeps the
 * primary tabs fitting on a phone (Primer's overflow menu is labelled "More" with no translation).
 */
export function ConnectionsButton() {
  const {
    state: { route },
    actions: { navigate },
  } = useRouter()
  const {
    state: { items },
  } = useConnections()
  const count = items?.length
  const label = count === undefined ? 'Conexões' : `Conexões (${count})`
  return (
    <IconButton
      icon={PlugIcon}
      variant={route === 'connections' ? 'default' : 'invisible'}
      aria-label={label}
      aria-current={route === 'connections' ? 'page' : undefined}
      onClick={() => navigate(paths.connections)}
    />
  )
}
