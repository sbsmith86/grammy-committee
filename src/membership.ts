import { useSyncExternalStore } from 'react'
import * as api from './api'
import type { Pick, Progress, Take } from './progress'
import { turnOff } from './reminders'

// Your place in a committee, kept on the device so the app works offline.
// Changes apply here first, wait in `unsent`, and go up on the next sync.

export interface Membership {
  /** Proves who you are. */
  token: string
  progress: Progress
  unsent: Progress
  /** As of the last sync. Missing until the first one. */
  committee?: api.Committee
  offline: boolean
}

const KEY = 'grammy-committee/membership'
const SYNC_EVERY = 15_000
const nothing: Progress = { picks: {}, takes: {} }

let membership = load()
let syncing = false
let syncAgain = false
const listeners = new Set<() => void>()

function load(): Membership | undefined {
  const saved = localStorage.getItem(KEY)
  if (saved) return JSON.parse(saved)
  // An app newly added to an iPhone's Home Screen gets a copy of Safari's
  // cookies but none of its other storage, so the cookie carries you over.
  const token = document.cookie.match(/(?:^|; )member=([^;]+)/)?.[1]
  return token ? newMembership(token) : undefined
}

function newMembership(token: string): Membership {
  return { token, progress: nothing, unsent: nothing, offline: false }
}

function set(next: Membership | undefined): void {
  membership = next
  if (next) localStorage.setItem(KEY, JSON.stringify(next))
  else localStorage.removeItem(KEY)
  listeners.forEach((notify) => notify())
}

export function useMembership(): Membership | undefined {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => membership,
  )
}

/** Makes this device yours. */
export function become(token: string): void {
  document.cookie = `member=${token}; max-age=31536000; path=/; samesite=strict; secure`
  if (membership?.token !== token) set(newMembership(token))
  void sync()
}

/** Forgets who you are on this device. Your ballot stays with the committee. */
export function leave(): void {
  // If this fails, the sender drops the device when its next push bounces.
  turnOff().catch(() => {})
  document.cookie = 'member=; max-age=0; path=/; samesite=strict; secure'
  set(undefined)
}

export function change({ picks = {}, takes = {} }: Partial<Progress>): void {
  if (!membership) return
  const add = (to: Progress): Progress => ({
    picks: { ...to.picks, ...picks },
    takes: { ...to.takes, ...takes },
  })
  set({ ...membership, progress: add(membership.progress), unsent: add(membership.unsent) })
  void sync()
}

/** Syncs now, then regularly and whenever the app comes back into view or online. */
export function keepSynced(): () => void {
  const syncIfVisible = () => {
    if (document.visibilityState === 'visible') void sync()
  }
  syncIfVisible()
  const timer = setInterval(syncIfVisible, SYNC_EVERY)
  document.addEventListener('visibilitychange', syncIfVisible)
  addEventListener('online', syncIfVisible)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', syncIfVisible)
    removeEventListener('online', syncIfVisible)
  }
}

async function sync(): Promise<void> {
  if (!membership) return
  if (syncing) {
    syncAgain = true
    return
  }
  syncing = true
  const { token, unsent } = membership
  try {
    const reply = await api.sync(token, unsent)
    if (membership?.token === token) set(applyReply(membership, unsent, reply))
  } catch {
    if (membership?.token === token) set({ ...membership, offline: true })
  }
  syncing = false
  if (syncAgain) {
    syncAgain = false
    void sync()
  }
}

/** Takes the server's state, keeping changes made while the request was under way. */
export function applyReply(
  current: Membership,
  sent: Progress,
  { picks, takes, ...committee }: api.CommitteeReply,
): Membership {
  const unsent: Progress = {
    picks: without<Pick>(current.unsent.picks, sent.picks),
    takes: without<Take>(current.unsent.takes, sent.takes),
  }
  return {
    token: current.token,
    progress: {
      picks: { ...picks, ...unsent.picks },
      takes: { ...takes, ...unsent.takes },
    },
    unsent,
    committee,
    offline: false,
  }
}

function without<T>(all: Record<string, T>, sent: Record<string, T>): Record<string, T> {
  return Object.fromEntries(Object.entries(all).filter(([key, value]) => sent[key] !== value))
}
