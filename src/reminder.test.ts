import { expect, it } from 'vitest'
import { categories } from './ballot'
import type { Progress } from './progress'
import { reminderFor, type ReminderChoices } from './reminder'

const all: ReminderChoices = { days: [1, 6], mission: true, streak: true, last_call: true }
const none: Progress = { picks: {}, takes: {} }
const picked = (n: number, day: string): Progress => ({
  picks: Object.fromEntries(categories.slice(0, n).map((c) => [c.number, { nominee: 0, day }])),
  takes: {},
})
const tuesday = '2026-12-29'
const wednesday = '2026-12-30'
const sunday = '2027-01-03'

it('names the next category on your days only', () => {
  expect(reminderFor(tuesday, all, none)).toEqual({
    title: 'Best Pop Solo Performance',
    body: '5 to hear',
    path: '/category/7',
  })
  expect(reminderFor(wednesday, all, none)).toBeUndefined()
  expect(reminderFor(tuesday, { ...all, mission: false }, none)).toBeUndefined()
})

it('warns on Sunday when the week is short, and otherwise names the next category', () => {
  expect(reminderFor(sunday, all, picked(3, tuesday))!.title).toBe('2 picks short this week')
  expect(reminderFor(sunday, all, picked(5, tuesday))!.path).toMatch(/^\/category/)
  expect(reminderFor(sunday, { ...all, streak: false }, none)!.path).toMatch(/^\/category/)
})

it('mentions a streak only if there is one to lose', () => {
  expect(reminderFor(sunday, all, none)!.body).toBe('Your goal is 5')
  expect(reminderFor(sunday, all, picked(10, '2026-12-23'))!.body).toBe('Keep your 1-week streak')
})

it('makes a last call the day before the show, then goes quiet', () => {
  expect(reminderFor('2027-02-06', all, picked(26, tuesday))).toEqual({
    title: 'Last call',
    body: '1 category left. The ballot locks tomorrow',
    path: '/ballot',
  })
  expect(reminderFor('2027-02-07', all, none)).toBeUndefined()
})

it('stays quiet once the ballot is complete', () => {
  expect(reminderFor(tuesday, all, picked(27, tuesday))).toBeUndefined()
})
