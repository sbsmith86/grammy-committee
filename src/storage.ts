import type { Progress } from './progress'

const KEY = 'grammy-committee'

export function load(): Progress {
  const saved = localStorage.getItem(KEY)
  return saved ? JSON.parse(saved) : { picks: {}, takes: {} }
}

export function save(progress: Progress): void {
  localStorage.setItem(KEY, JSON.stringify(progress))
}
