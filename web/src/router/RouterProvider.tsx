import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { RouterContext, routeOf } from './router'

const currentLocation = () => ({ pathname: window.location.pathname, search: window.location.search })

/** A few screens do not justify a routing library: the History API plus `popstate` is enough. */
export function RouterProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState(currentLocation)

  useEffect(() => {
    const onPopState = () => setLocation(currentLocation())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = useCallback((path: string) => {
    const url = new URL(path, window.location.origin)
    if (url.pathname === window.location.pathname && url.search === window.location.search) return
    window.history.pushState(null, '', url)
    setLocation(currentLocation())
    window.scrollTo(0, 0)
  }, [])

  const setQuery = useCallback((changes: Record<string, string | null>) => {
    const url = new URL(window.location.href)
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) url.searchParams.delete(key)
      else url.searchParams.set(key, value)
    }
    window.history.replaceState(null, '', url)
    setLocation(currentLocation())
  }, [])

  const value = useMemo(
    () => ({
      state: { route: routeOf(location.pathname), pathname: location.pathname, query: new URLSearchParams(location.search) },
      actions: { navigate, setQuery },
    }),
    [location, navigate, setQuery],
  )

  return <RouterContext value={value}>{children}</RouterContext>
}
