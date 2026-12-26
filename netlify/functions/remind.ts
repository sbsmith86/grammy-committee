import {
  generateVAPIDKeys,
  sendNotification,
  WebPushError,
  type PushSubscription,
} from 'web-push'
import type { Progress } from '../../src/progress'
import { reminderFor, type ReminderChoices } from '../../src/reminder'

// Pushes the reminders that are due. Netlify runs it every 15 minutes.

export const config = { schedule: '*/15 * * * *' }

const SITE = 'https://grammy-committee.netlify.app'

interface Device extends Progress {
  subscription: PushSubscription
  /** The device's local day. */
  day: string
  settings: ReminderChoices
}

async function call<T>(name: string, args: object): Promise<T> {
  const url = process.env.SUPABASE_URL ?? 'https://owugqfmftncqjvywvizw.supabase.co'
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: process.env.SUPABASE_SECRET_KEY! },
    body: JSON.stringify(args),
  })
  if (!response.ok) throw new Error(`${name} failed with ${response.status}`)
  return (response.status === 204 ? undefined : await response.json()) as T
}

export default async function remind(): Promise<void> {
  const fresh = generateVAPIDKeys()
  const keys = await call<typeof fresh>('push_key_pair', {
    new_public: fresh.publicKey,
    new_private: fresh.privateKey,
  })
  const devices = await call<Device[]>('claim_reminders', {})
  const results = await Promise.allSettled(
    devices.map(async ({ subscription, day, settings, picks, takes }) => {
      const reminder = reminderFor(day, settings, { picks, takes })
      if (!reminder) return
      try {
        await sendNotification(subscription, JSON.stringify(reminder), {
          vapidDetails: { subject: SITE, ...keys },
          // Seconds to keep trying if the device is off.
          TTL: 4 * 60 * 60,
          timeout: 10_000,
        })
      } catch (error) {
        const gone = error instanceof WebPushError && [404, 410].includes(error.statusCode)
        if (!gone) throw error
        // The app was removed from the device, or notifications were turned off.
        await call('stop_reminders', { device_endpoint: subscription.endpoint })
      }
    }),
  )
  for (const result of results) if (result.status === 'rejected') console.error(result.reason)
  console.log(`${devices.length} due`)
}
