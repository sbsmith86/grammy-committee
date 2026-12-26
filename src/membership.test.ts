import { expect, it, vi } from 'vitest'
import type { CommitteeReply } from './api'
import type { Membership } from './membership'
import { tally } from './people'
import type { Progress } from './progress'

vi.stubGlobal('localStorage', { getItem: () => null })
vi.stubGlobal('document', { cookie: '' })
const { applyReply } = await import('./membership')

const day = '2026-12-26'
const progress = (nominee: number): Progress => ({ picks: { 1: { nominee, day } }, takes: {} })
const reply = (saved: Progress): CommitteeReply => ({
  me: 'shae',
  invite: 'abc',
  members: [
    { id: 'shae', name: 'Shae', voted: [1] },
    { id: 'alex', name: 'Alex', voted: [1] },
    { id: 'nia', name: 'Nia', voted: [1] },
  ],
  votes: [
    { member: 'alex', category: 1, nominee: 5 },
    { member: 'nia', category: 1, nominee: 5 },
  ],
  ...saved,
})
const member = (unsent: Progress): Membership => ({
  token: 't',
  progress: unsent,
  unsent,
  offline: true,
})

it('clears what was sent and takes in changes from your other devices', () => {
  const sent = progress(2)
  const saved = {
    picks: { ...sent.picks, 7: { nominee: 0, day } },
    takes: { 'song:x': 'love' },
  } as Progress
  const result = applyReply(member(sent), sent, reply(saved))
  expect(result.unsent).toEqual({ picks: {}, takes: {} })
  expect(result.progress).toEqual(saved)
  expect(result.offline).toBe(false)
})

it('keeps a pick you changed while the last one was being sent', () => {
  const sent = progress(2)
  const result = applyReply(member(progress(3)), sent, reply(sent))
  expect(result.progress.picks[1]!.nominee).toBe(3)
  expect(result.unsent.picks[1]!.nominee).toBe(3)
})

it('tallies votes, the most popular first', () => {
  const sent = progress(2)
  const result = tally(applyReply(member(sent), sent, reply(sent)), 1)
  expect(result.map((t) => [t.nominee, t.voters.map((v) => v.name)])).toEqual([
    [5, ['Alex', 'Nia']],
    [2, ['Shae']],
  ])
})
