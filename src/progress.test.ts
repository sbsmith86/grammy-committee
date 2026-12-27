import { describe, expect, it } from 'vitest'
import { categories, findCategory, groups, listenUrl, workKey } from './ballot'
import {
  daysToShow,
  heardCount,
  nextCategory,
  nextUnheard,
  rank,
  streak,
  thisWeek,
  type Progress,
} from './progress'

const empty: Progress = { picks: {}, takes: {} }

/** Picks the first `count` categories on `day`, on top of `progress`. */
function pick(progress: Progress, count: number, day: string): Progress {
  const open = categories.filter((c) => !progress.picks[c.number]).slice(0, count)
  const picks = Object.fromEntries(open.map((c) => [c.number, { nominee: 0, day }]))
  return { ...progress, picks: { ...progress.picks, ...picks } }
}

describe('ballot', () => {
  it('lists every category in exactly one group', () => {
    expect(groups.flatMap((g) => g.numbers).sort((a, b) => a - b)).toEqual(
      categories.map((c) => c.number),
    )
  })

  it('searches for something specific for every nominee', () => {
    for (const c of categories) {
      for (const n of c.nominees) expect(listenUrl(c, n)).not.toContain('undefined')
    }
  })
})

describe('next category', () => {
  it('counts a song heard once in every category it is up for', () => {
    const record = findCategory(1)!
    const pop = findCategory(7)!
    const manINeed = record.nominees.find((n) => n.title === 'Man I Need')!
    const progress: Progress = { picks: {}, takes: { [workKey(record, manINeed)]: 'love' } }
    expect(heardCount(progress, record)).toBe(1)
    expect(heardCount(progress, pop)).toBe(1)
  })

  it('suggests every category once, people last', () => {
    let progress = empty
    const order: string[] = []
    for (let c = nextCategory(progress); c; c = nextCategory(progress)) {
      order.push(c.kind)
      progress = {
        takes: {
          ...progress.takes,
          ...Object.fromEntries(c.nominees.map((n) => [workKey(c, n), 'maybe'])),
        },
        picks: { ...progress.picks, [c.number]: { nominee: 0, day: '2027-01-01' } },
      }
    }
    expect(order).toHaveLength(27)
    expect(order.slice(-2)).toEqual(['person', 'person'])
  })

  it('moves to the next unheard nominee, wrapping round, until all are heard', () => {
    const c = findCategory(7)!
    const heard = (...indexes: number[]): Progress => ({
      picks: {},
      takes: Object.fromEntries(indexes.map((i) => [workKey(c, c.nominees[i]!), 'no'])),
    })
    expect(nextUnheard(heard(0), c, 1)).toBe(1)
    expect(nextUnheard(heard(2, 3, 4), c, 5)).toBe(0)
    expect(nextUnheard(heard(0, 1, 2, 3, 4), c, 2)).toBeUndefined()
  })
})

describe('weeks', () => {
  it('counts calendar days to the show', () => {
    expect(daysToShow('2026-12-26')).toBe(43)
    expect(daysToShow('2027-02-07')).toBe(0)
    expect(daysToShow('2027-02-08')).toBe(0)
  })

  it('spreads what is left over the weeks that remain, show week included', () => {
    expect(thisWeek(empty, '2026-12-26')).toEqual({ picked: 0, goal: 4 })
    expect(thisWeek(empty, '2027-02-07')).toEqual({ picked: 0, goal: 27 })
  })

  it('keeps the goal still while you pick during the week', () => {
    expect(thisWeek(pick(empty, 3, '2026-12-28'), '2027-01-03')).toEqual({ picked: 3, goal: 5 })
  })

  it('counts weeks in a row that met the goal', () => {
    const one = pick(empty, 5, '2026-12-29')
    expect(streak(one, '2027-01-03')).toBe(1)
    // The following week is not over yet, so it does not break the streak.
    expect(streak(one, '2027-01-08')).toBe(1)
    expect(streak(pick(one, 5, '2027-01-08'), '2027-01-08')).toBe(2)
    expect(streak(one, '2027-01-11')).toBe(0)
  })
})

it('ranks by picks', () => {
  expect(rank(0)).toEqual({ name: 'Newcomer', next: { name: 'Listener', toGo: 3 } })
  expect(rank(10)).toEqual({ name: 'Critic', next: { name: 'Juror', toGo: 8 } })
  expect(rank(27)).toEqual({ name: 'Chair', next: undefined })
})
