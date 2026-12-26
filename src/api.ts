import type { Progress } from './progress'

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
  invite: string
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
  return response.json()
}

export const createCommittee = (name: string) =>
  call<string>('create_committee', { member_name: name })

export const joinCommittee = (invite: string, name: string) =>
  call<string>('join_committee', { invite_code: invite, member_name: name })

export const previewCommittee = (invite: string) =>
  call<string[]>('preview_committee', { invite_code: invite })

export const sync = (token: string, changes: Progress) =>
  call<CommitteeReply>('sync', {
    member_token: token,
    new_picks: changes.picks,
    new_takes: changes.takes,
  })
