import type { Membership } from './membership'

export interface Person {
  id: string
  name: string
  isMe: boolean
  voted: number[]
}

/** Everyone in the committee, in the order they joined. */
export function people({ committee, progress }: Membership): Person[] {
  return (committee?.members ?? []).map((member) => {
    const isMe = member.id === committee!.me
    // Your own picks count at once, even before they reach the server.
    return { ...member, isMe, voted: isMe ? Object.keys(progress.picks).map(Number) : member.voted }
  })
}

export interface Tally {
  nominee: number
  voters: Person[]
}

/** Votes you may see in a category, the most popular nominee first. */
export function tally(membership: Membership, category: number): Tally[] {
  const byNominee = new Map<number, Person[]>()
  for (const person of people(membership)) {
    const nominee = person.isMe
      ? membership.progress.picks[category]?.nominee
      : membership.committee!.votes.find((v) => v.member === person.id && v.category === category)
          ?.nominee
    if (nominee !== undefined) byNominee.set(nominee, [...(byNominee.get(nominee) ?? []), person])
  }
  return [...byNominee]
    .map(([nominee, voters]) => ({ nominee, voters }))
    .sort((a, b) => b.voters.length - a.voters.length)
}
