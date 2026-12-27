import { useSyncExternalStore } from 'react'

// Screens live in the URL hash (#/category/10), so the phone's back gesture
// works and any static host can serve the app.

export function currentPath(): string {
  return location.hash.slice(1) || '/'
}

export function navigate(path: string, { replace = false } = {}): void {
  if (replace) history.replaceState(history.state, '', `#${path}`)
  else history.pushState({ from: currentPath() }, '', `#${path}`)
  dispatchEvent(new PopStateEvent('popstate'))
  scrollTo(0, 0)
}

/** Goes to a parent screen, stepping back in history when that is where you came from. */
export function navigateUp(path: string): void {
  if (history.state?.from === path) history.back()
  else navigate(path, { replace: true })
}

function subscribe(onChange: () => void): () => void {
  addEventListener('popstate', onChange)
  return () => removeEventListener('popstate', onChange)
}

export function usePath(): string {
  return useSyncExternalStore(subscribe, currentPath)
}
