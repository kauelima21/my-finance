import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { RouterContext, routeOf } from './router'

/** Two screens do not justify a routing library: the History API plus `popstate` is enough. */
export function RouterProvider({ children }: { children: ReactNode }) {
  const [pathname, setPathname] = useState(() => window.location.pathname)

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = useCallback((path: string) => {
    if (path === window.location.pathname) return
    window.history.pushState(null, '', path)
    setPathname(path)
    window.scrollTo(0, 0)
  }, [])

  const value = useMemo(
    () => ({ state: { route: routeOf(pathname), pathname }, actions: { navigate } }),
    [pathname, navigate],
  )

  return <RouterContext value={value}>{children}</RouterContext>
}
