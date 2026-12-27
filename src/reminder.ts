import {
  daysToShow,
  heardCount,
  nextCategory,
  streak,
  thisWeek,
  weekday,
  type Progress,
} from './progress'
import { categories, type Category } from './ballot'

// What a reminder says. The app previews it and the scheduled sender pushes it.

export interface ReminderChoices {
  /** Days for "Next category", where 0 is Monday. */
  days: number[]
  mission: boolean
  streak: boolean
  last_call: boolean
}

export interface Reminder {
  title: string
  body: string
  /** The screen it opens. */
  path: string
}

const SUNDAY = 6
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export function categoryReminder(progress: Progress, next: Category): Reminder {
  const heard = heardCount(progress, next)
  const unheard = next.nominees.length - heard
  return {
    title: next.name,
    body: !unheard
      ? 'All heard. Make your pick'
      : heard
        ? `${unheard} new, ${heard} already heard`
        : `${unheard} to hear`,
    path: `/category/${next.number}`,
  }
}

/** The one reminder to send on a day, if any: the most urgent that applies. */
export function reminderFor(
  day: string,
  choices: ReminderChoices,
  progress: Progress,
): Reminder | undefined {
  const next = nextCategory(progress)
  const daysLeft = daysToShow(day)
  if (!next || daysLeft === 0) return

  if (choices.last_call && daysLeft === 1) {
    const left = categories.length - Object.keys(progress.picks).length
    return {
      title: 'Last call',
      body: `${count(left, 'category', 'categories')} left. The ballot locks tomorrow`,
      path: '/ballot',
    }
  }
  const { picked, goal } = thisWeek(progress, day)
  if (choices.streak && weekday(day) === SUNDAY && picked < goal) {
    const weeks = streak(progress, day)
    return {
      title: `${count(goal - picked, 'pick', 'picks')} short this week`,
      body: weeks ? `Keep your ${weeks}-week streak` : `Your goal is ${goal}`,
      path: '/',
    }
  }
  if (choices.mission && choices.days.includes(weekday(day))) return categoryReminder(progress, next)
}
