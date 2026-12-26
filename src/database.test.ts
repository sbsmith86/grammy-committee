import { PGlite } from '@electric-sql/pglite'
import { beforeEach, expect, it } from 'vitest'
import migration from '../supabase/migrations/20261226000000_committee.sql?raw'
import type { CommitteeReply } from './api'

let db: PGlite

beforeEach(async () => {
  db = new PGlite()
  await db.exec('create role anon; create role authenticated;')
  await db.exec(migration)
  // From here on, the tests can do only what a browser can.
  await db.exec('set role anon')
})

async function call<T>(sql: string, params: unknown[]): Promise<T> {
  const { rows } = await db.query<{ result: T }>(`select ${sql} as result`, params)
  return rows[0]!.result
}
const create = (name: string) => call<string>('create_committee($1)', [name])
const join = (invite: string, name: string) =>
  call<string>('join_committee($1, $2)', [invite, name])
const sync = (token: string, picks = {}, takes = {}) =>
  call<CommitteeReply>('sync($1, $2, $3)', [token, picks, takes])

async function pair() {
  const shae = await create('Shae')
  const { invite } = await sync(shae)
  return { shae, invite, alex: await join(invite, 'Alex') }
}

const pick = (nominee: number) => ({ nominee, day: '2026-12-26' })

it('shows that someone voted, but not what, until you vote too', async () => {
  const { shae, alex } = await pair()
  await sync(alex, { 1: pick(3), 2: pick(0) })

  const before = await sync(shae)
  expect(before.members.map((m) => [m.name, m.voted])).toEqual([
    ['Shae', []],
    ['Alex', [1, 2]],
  ])
  expect(before.votes).toEqual([])

  const after = await sync(shae, { 1: pick(5) })
  expect(after.votes).toEqual([{ member: before.members[1]!.id, category: 1, nominee: 3 }])
})

it('keeps committees apart', async () => {
  const { alex } = await pair()
  await sync(alex, { 1: pick(3) })
  const other = await sync(await create('Nia'), { 1: pick(0) })
  expect(other.members.map((m) => m.name)).toEqual(['Nia'])
  expect(other.votes).toEqual([])
})

it('changes a pick but keeps the day it was first made', async () => {
  const token = await create('Shae')
  await sync(token, { 1: pick(3) }, { 'song:berghain': 'no' })
  const reply = await sync(
    token,
    { 1: { nominee: 4, day: '2027-01-15' } },
    { 'song:berghain': 'love' },
  )
  expect(reply.picks).toEqual({ 1: { nominee: 4, day: '2026-12-26' } })
  expect(reply.takes).toEqual({ 'song:berghain': 'love' })
})

it('turns away unknown invites, taken names, blank names and unknown members', async () => {
  const { invite } = await pair()
  await expect(join('nope', 'Jo')).rejects.toThrow('invite_not_found')
  await expect(join(invite, ' alex ')).rejects.toThrow('name_taken')
  await expect(join(invite, '  ')).rejects.toThrow('check constraint')
  await expect(sync('00000000-0000-0000-0000-000000000000')).rejects.toThrow('member_not_found')
})

it('lists the names behind an invite', async () => {
  const { invite } = await pair()
  expect(await call('preview_committee($1)', [invite])).toEqual(['Shae', 'Alex'])
  expect(await call('preview_committee($1)', ['nope'])).toEqual([])
})

it('keeps the tables closed to the browser', async () => {
  await pair()
  for (const table of ['committees', 'members', 'picks', 'takes']) {
    await expect(db.query(`select * from ${table}`)).rejects.toThrow('permission denied')
  }
})
