import artistData from './data/artists.json'
import categoryData from './data/ballot.json'

export type Kind = 'song' | 'album' | 'person' | 'remix' | 'video'

export interface Nominee {
  artist: string
  title?: string
  songwriters?: string
  originalArtist?: string
}

export interface Category {
  number: number
  name: string
  kind: Kind
  description: string
  nominees: Nominee[]
}

interface Artist {
  from?: string
  sound: string
  startWith?: string
}

export const categories = categoryData as Category[]
const artists: Record<string, Artist> = artistData

export const groups: { name: string; numbers: number[] }[] = [
  { name: 'The big ones', numbers: [1, 2, 3, 4, 6] },
  { name: 'Pop', numbers: [7, 8, 10, 38] },
  { name: 'Dance', numbers: [11, 12, 13, 14] },
  { name: 'Alternative', numbers: [19, 20] },
  { name: 'R&B', numbers: [21, 22, 23, 24, 25, 26] },
  { name: 'Rap', numbers: [27, 28, 29, 30] },
  { name: 'Comedy and video', numbers: [74, 80] },
]

export function findCategory(number: number): Category | undefined {
  return categories.find((c) => c.number === number)
}

/**
 * Identifies the thing you listen to. The same song can be up for several
 * categories; it has one key, so hearing it once counts in all of them.
 */
export function workKey(category: Category, nominee: Nominee): string {
  return `${category.kind}:${(nominee.title ?? nominee.artist).toLowerCase()}`
}

/** What to show in large type, and the line under it. */
export function labels(nominee: Nominee): { main: string; sub?: string } {
  return nominee.title ? { main: nominee.title, sub: nominee.artist } : { main: nominee.artist }
}

/** The lead artist of a credit such as "RAYE featuring Hans Zimmer". */
function leadArtist(nominee: Nominee): string {
  return Object.keys(artists).find((name) => nominee.artist.startsWith(name)) ?? nominee.artist
}

export function artistInfo(nominee: Nominee): Artist | undefined {
  return artists[leadArtist(nominee)]
}

/** Names of the other categories this nominee's lead artist is up for. */
export function alsoUpFor(category: Category, nominee: Nominee): string[] {
  const artist = leadArtist(nominee)
  return categories
    .filter((c) => c !== category && c.nominees.some((n) => n.artist.includes(artist)))
    .map((c) => c.name)
}

const COMEDY_ALBUM = 74

export function listenUrl(category: Category, nominee: Nominee): string {
  const { artist, title } = nominee
  const terms = {
    song: [artist, title],
    album: [artist, title, category.number === COMEDY_ALBUM ? 'comedy' : 'full album'],
    video: [artist, title, 'official video'],
    remix: [artist, title, nominee.originalArtist, 'remix'],
    person: [artist, artistInfo(nominee)?.startWith],
  }[category.kind]
  const query = terms.filter(Boolean).join(' ')
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
}
