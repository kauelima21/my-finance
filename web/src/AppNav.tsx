import { CreditCardIcon, ListUnorderedIcon, PlugIcon } from '@primer/octicons-react'
import { UnderlineNav } from '@primer/react'
import type { MouseEvent, KeyboardEvent } from 'react'
import { useConnections } from './items/connections'
import { paths, useRouter, type Route } from './router/router'

export function AppNav() {
  const {
    state: { route },
    actions: { navigate },
  } = useRouter()
  const {
    state: { items },
  } = useConnections()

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
      <UnderlineNav.Item href={paths.bills} icon={CreditCardIcon} aria-current={current('bills')} onSelect={go(paths.bills)}>
        Faturas
      </UnderlineNav.Item>
      <UnderlineNav.Item
        href={paths.connections}
        icon={PlugIcon}
        counter={items?.length}
        aria-current={current('connections')}
        onSelect={go(paths.connections)}
      >
        Conexões
      </UnderlineNav.Item>
    </UnderlineNav>
  )
}
