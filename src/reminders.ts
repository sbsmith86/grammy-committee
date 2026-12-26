import { useSyncExternalStore } from 'react'
import * as api from './api'
import type { ReminderChoices } from './reminder'

// Reminders on this device: its settings, and its subscription to push messages.

export interface ReminderSettings extends ReminderChoices {
  /** Local time, as HH:MM. */
  at: string
}

export type Availability = 'ready' | 'install' | 'blocked' | 'unsupported'

interface State {
  on: boolean
  settings: ReminderSettings
}

const KEY = 'grammy-committee/reminders'
const saved = localStorage.getItem(KEY)
let state: State = saved
  ? JSON.parse(saved)
  : {
      on: false,
      settings: { days: [1, 3, 6], at: '19:30', mission: true, streak: true, last_call: true },
    }
const listeners = new Set<() => void>()

function set(next: State): void {
  state = next
  localStorage.setItem(KEY, JSON.stringify(next))
  listeners.forEach((notify) => notify())
}

export function useReminders(): State {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => state,
  )
}

export function availability(): Availability {
  if ('PushManager' in window && 'Notification' in window) {
    return Notification.permission === 'denied' ? 'blocked' : 'ready'
  }
  // iPhones and iPads offer push only to apps on the Home Screen. iPads say they are Macs.
  const isApple =
    /iPhone|iPad/.test(navigator.userAgent) ||
    (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)
  const installed = matchMedia('(display-mode: standalone)').matches
  return isApple && !installed ? 'install' : 'unsupported'
}

async function subscription(): Promise<PushSubscription | null> {
  const worker = await navigator.serviceWorker?.getRegistration()
  return (await worker?.pushManager?.getSubscription()) ?? null
}

const save = (token: string, to: PushSubscription, settings: ReminderSettings) =>
  api.saveReminders(token, to.toJSON(), {
    ...settings,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  })

/** Asks for permission and subscribes. False if permission was refused. */
export async function turnOn(token: string): Promise<boolean> {
  // First, while the tap still counts: iPhones ignore requests made later.
  if ((await Notification.requestPermission()) !== 'granted') return false
  const key = await api.pushPublicKey()
  if (!key) throw new Error('The sender has not run yet')
  const worker = await navigator.serviceWorker.ready
  const device = await worker.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key,
  })
  await save(token, device, state.settings)
  set({ ...state, on: true })
  return true
}

export async function turnOff(): Promise<void> {
  if (!state.on) return
  set({ ...state, on: false })
  const device = await subscription()
  if (!device) return
  await device.unsubscribe()
  await api.stopReminders(device.endpoint)
}

/** Changes settings, and tells the sender if reminders are on. */
export async function changeSettings(
  token: string,
  changes: Partial<ReminderSettings>,
): Promise<void> {
  set({ ...state, settings: { ...state.settings, ...changes } })
  if (state.on) await resave(token)
}

/**
 * Sends the current settings again, which picks up a new time zone. Reminders
 * go off if the device has dropped its subscription.
 */
export async function resave(token: string): Promise<void> {
  if (!state.on) return
  const device = await subscription()
  if (device) await save(token, device, state.settings)
  else set({ ...state, on: false })
}
