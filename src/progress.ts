import { categories, workKey, type Category } from './ballot'

export type Take = 'no' | 'maybe' | 'love'

export interface Pick {
  /** Position in the category's nominee list. */
  nominee: number
  /** The local day the category was first picked, as YYYY-MM-DD. */
  day: string
}

export interface Progress {
  picks: Record<number, Pick>
  takes: Record<string, Take>
}

export const SHOW_DAY = '2027-02-07'

/** Days since 1970 for a calendar date, unaffected by time zones and clock changes. */
function dayNumber(day: string): number {
  return Date.parse(day) / 864e5
}

export function localDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function daysToShow(today: string): number {
  return Math.max(0, dayNumber(SHOW_DAY) - dayNumber(today))
}

/** Weeks run Monday to Sunday, and the show is on a Sunday. */
function weekNumber(day: string): number {
  // 1970-01-01 was a Thursday.
  return Math.floor((dayNumber(day) + 3) / 7)
}

/** 0 is Monday, 6 is Sunday. */
export function weekday(day: string): number {
  return (dayNumber(day) + 3) % 7
}

export interface Week {
  picked: number
  goal: number
}

function weekProgress(progress: Progress, week: number): Week {
  const pickWeeks = Object.values(progress.picks).map((p) => weekNumber(p.day))
  const leftAtStart = categories.length - pickWeeks.filter((w) => w < week).length
  const weeksLeft = Math.max(1, weekNumber(SHOW_DAY) - week + 1)
  return {
    picked: pickWeeks.filter((w) => w === week).length,
    goal: Math.ceil(leftAtStart / weeksLeft),
  }
}

/** An even share of what was unpicked on Monday, so the goal holds still all week. */
export function thisWeek(progress: Progress, today: string): Week {
  return weekProgress(progress, weekNumber(today))
}

/** Weeks in a row that met their goal. The current week adds to it but can't break it. */
export function streak(progress: Progress, today: string): number {
  const current = weekNumber(today)
  const met = (week: number) => {
    const { picked, goal } = weekProgress(progress, week)
    return picked > 0 && picked >= goal
  }
  let count = met(current) ? 1 : 0
  for (let week = current - 1; met(week); week--) count++
  return count
}

export function heardCount(progress: Progress, category: Category): number {
  return category.nominees.filter((n) => progress.takes[workKey(category, n)]).length
}

/**
 * The unpicked category with the least left to hear. Categories that judge a
 * person come last, because the songs and albums introduce them.
 */
export function nextCategory(progress: Progress): Category | undefined {
  const isPerson = (c: Category) => (c.kind === 'person' ? 1 : 0)
  const heard = (c: Category) => heardCount(progress, c)
  const unheard = (c: Category) => c.nominees.length - heard(c)
  return categories
    .filter((c) => !progress.picks[c.number])
    .sort((a, b) => isPerson(a) - isPerson(b) || unheard(a) - unheard(b) || heard(b) - heard(a))[0]
}

/** The next nominee without a take, searching from `from` and wrapping round. */
export function nextUnheard(
  progress: Progress,
  category: Category,
  from: number,
): number | undefined {
  const { nominees } = category
  return nominees
    .map((_, i) => (from + i) % nominees.length)
    .find((i) => !progress.takes[workKey(category, nominees[i]!)])
}

const RANKS = [
  { name: 'Newcomer', at: 0 },
  { name: 'Listener', at: 3 },
  { name: 'Critic', at: 9 },
  { name: 'Juror', at: 18 },
  { name: 'Chair', at: 27 },
]

export function rank(picked: number): { name: string; next?: { name: string; toGo: number } } {
  const upcoming = RANKS.find((r) => r.at > picked)
  return {
    name: RANKS.findLast((r) => r.at <= picked)!.name,
    next: upcoming && { name: upcoming.name, toGo: upcoming.at - picked },
  }
}
