import { useEffect, useRef, useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react'

const NAVIGATE_EVENT = 'arcpay:navigate'

/** Client-side navigation through the History API. Works with static SPA hosting. */
export function navigate(to: string, options: { replace?: boolean } = {}): void {
  if (options.replace) window.history.replaceState(null, '', to)
  else window.history.pushState(null, '', to)
  window.dispatchEvent(new Event(NAVIGATE_EVENT))
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange)
  window.addEventListener(NAVIGATE_EVENT, onChange)
  return () => {
    window.removeEventListener('popstate', onChange)
    window.removeEventListener(NAVIGATE_EVENT, onChange)
  }
}

const getSnapshot = (): string => `${window.location.pathname}${window.location.search}`

export interface RouterLocation {
  pathname: string
  search: string
}

export function useLocation(): RouterLocation {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => '/')
  const queryAt = snapshot.indexOf('?')
  const rawPath = queryAt === -1 ? snapshot : snapshot.slice(0, queryAt)
  const pathname = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath
  return { pathname: pathname || '/', search: queryAt === -1 ? '' : snapshot.slice(queryAt) }
}

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string
  children: ReactNode
}

export function Link({ to, onClick, children, ...rest }: LinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)
    if (event.defaultPrevented || event.button !== 0) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (rest.target && rest.target !== '_self') return
    event.preventDefault()
    navigate(to)
  }
  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  )
}

/** Scrolls to top and sets the document title whenever the route changes. */
export function useRouteEffects(pathname: string, title: string): void {
  const firstRender = useRef(true)
  useEffect(() => {
    window.scrollTo({ top: 0 })
    // Move focus to the page content after navigation so keyboard and screen-reader users start at the top.
    if (firstRender.current) firstRender.current = false
    else document.getElementById('main')?.focus({ preventScroll: true })
  }, [pathname])
  useEffect(() => {
    document.title = title
  }, [title])
}
