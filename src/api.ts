import type { Progress } from './progress'
import type { ReminderSettings } from './reminders'

export interface Member {
  id: string
  name: string
  /** Numbers of the categories they have voted in. */
  voted: number[]
}

/** Someone else's vote, in a category you have voted in too. */
export interface Vote {
  member: string
  category: number
  nominee: number
}

export interface Committee {
  me: string
  members: Member[]
  votes: Vote[]
}

export type CommitteeReply = Committee & Progress

/** A refusal from the database, such as "name_taken". Anything else is a connection problem. */
export class Refusal extends Error {}

async function call<T>(name: string, args: object): Promise<T> {
  const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
    body: JSON.stringify(args),
  })
  if (response.status === 400) throw new Refusal((await response.json()).message)
  if (!response.ok) throw new Error(`${name} failed with ${response.status}`)
  return (response.status === 204 ? undefined : await response.json()) as T
}

export const join = (name: string) => call<string>('join_committee', { member_name: name })

export const comeBack = (name: string) => call<string>('come_back', { member_name: name })

export const memberNames = () => call<string[]>('member_names', {})

export const sync = (token: string, changes: Progress) =>
  call<CommitteeReply>('sync', {
    member_token: token,
    new_picks: changes.picks,
    new_takes: changes.takes,
  })

export const pushPublicKey = () => call<string | null>('push_public_key', {})

export const saveReminders = (
  token: string,
  subscription: PushSubscriptionJSON,
  settings: ReminderSettings & { timezone: string },
) => call<void>('save_reminders', { member_token: token, subscription, settings })

export const stopReminders = (endpoint: string) =>
  call<void>('stop_reminders', { device_endpoint: endpoint })
