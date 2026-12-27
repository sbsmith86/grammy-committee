import { useSyncExternalStore } from 'react'

// Screens live in the URL hash (#/category/10), so the phone's back gesture
// works and any static host can serve the app.

export function currentPath(): string {
  return location.hash.slice(1) || '/'
}

/** `from` is where Back should lead, when that differs from the address showing now. */
export function navigate(path: string, options: { replace?: boolean; from?: string } = {}): void {
  const { replace, from } = options
  if (from) history.replaceState(history.state, '', `#${from}`)
  if (replace) history.replaceState(history.state, '', `#${path}`)
  else history.pushState({ from: currentPath() }, '', `#${path}`)
  scrollTo(0, 0)
  dispatchEvent(new PopStateEvent('popstate'))
}

export function cameFrom(path: string): boolean {
  return history.state?.from === path
}

/** Goes to a parent screen, stepping back in history when that is where you came from. */
export function navigateUp(path: string): void {
  if (cameFrom(path)) history.back()
  else navigate(path, { replace: true })
}

function subscribe(onChange: () => void): () => void {
  addEventListener('popstate', onChange)
  return () => removeEventListener('popstate', onChange)
}

export function usePath(): string {
  return useSyncExternalStore(subscribe, currentPath)
}
