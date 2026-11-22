import { createContext, use } from 'react'

export const paths = {
  bills: '/',
  connections: '/conexoes',
} as const

export type Route = keyof typeof paths | 'notFound'

export function routeOf(pathname: string): Route {
  const normalized = pathname.replace(/\/+$/, '') || '/'
  const match = (Object.keys(paths) as (keyof typeof paths)[]).find((route) => paths[route] === normalized)
  return match ?? 'notFound'
}

type RouterContextValue = {
  state: { route: Route; pathname: string }
  actions: { navigate: (path: string) => void }
}

export const RouterContext = createContext<RouterContextValue | null>(null)

export function useRouter(): RouterContextValue {
  const context = use(RouterContext)
  if (!context) throw new Error('useRouter precisa estar dentro de <RouterProvider>')
  return context
}
