import { createContext, use } from 'react'

export const paths = {
  statement: '/',
  projection: '/projecao',
  installments: '/parcelamentos',
  connections: '/conexoes',
} as const

export type Route = keyof typeof paths | 'notFound'

/** Old addresses that still work. */
const aliases: Record<string, keyof typeof paths> = { '/faturas': 'projection' }

export function routeOf(pathname: string): Route {
  const normalized = pathname.replace(/\/+$/, '') || '/'
  if (aliases[normalized]) return aliases[normalized]
  const match = (Object.keys(paths) as (keyof typeof paths)[]).find((route) => paths[route] === normalized)
  return match ?? 'notFound'
}

type RouterContextValue = {
  state: { route: Route; pathname: string; query: URLSearchParams }
  actions: {
    navigate: (path: string) => void
    /** Merges into the current query string without adding a history entry; `null` removes a key. */
    setQuery: (changes: Record<string, string | null>) => void
  }
}

export const RouterContext = createContext<RouterContextValue | null>(null)

export function useRouter(): RouterContextValue {
  const context = use(RouterContext)
  if (!context) throw new Error('useRouter precisa estar dentro de <RouterProvider>')
  return context
}
