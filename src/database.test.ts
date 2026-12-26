import { PGlite } from '@electric-sql/pglite'
import { beforeEach, expect, it } from 'vitest'
import type { CommitteeReply } from './api'

const migrations = import.meta.glob<string>('../supabase/migrations/*.sql', {
  query: '?raw',
  import: 'default',
  eager: true,
})
let db: PGlite

beforeEach(async () => {
  db = new PGlite()
  await db.exec('create role anon; create role authenticated;')
  for (const file of Object.keys(migrations).sort()) await db.exec(migrations[file]!)
  // From here on, the tests can do only what a browser can.
  await db.exec('set role anon')
})

async function call<T>(sql: string, params: unknown[]): Promise<T> {
  const { rows } = await db.query<{ result: T }>(`select ${sql} as result`, params)
  return rows[0]!.result
}
const join = (name: string) => call<string>('join_committee($1)', [name])
const comeBack = (name: string) => call<string>('come_back($1)', [name])
const sync = (token: string, picks = {}, takes = {}) =>
  call<CommitteeReply>('sync($1, $2, $3)', [token, picks, takes])

const pair = async () => ({ shae: await join('Shae'), alex: await join('Alex') })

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

it('changes a pick but keeps the day it was first made', async () => {
  const token = await join('Shae')
  await sync(token, { 1: pick(3) }, { 'song:berghain': 'no' })
  const reply = await sync(
    token,
    { 1: { nominee: 4, day: '2027-01-15' } },
    { 'song:berghain': 'love' },
  )
  expect(reply.picks).toEqual({ 1: { nominee: 4, day: '2026-12-26' } })
  expect(reply.takes).toEqual({ 'song:berghain': 'love' })
})

it('turns away taken names, blank names and unknown members', async () => {
  await pair()
  await expect(join(' alex ')).rejects.toThrow('name_taken')
  await expect(join('  ')).rejects.toThrow('check constraint')
  await expect(sync('00000000-0000-0000-0000-000000000000')).rejects.toThrow('member_not_found')
})

it('lets members back into their own ballot by name', async () => {
  const { shae, alex } = await pair()
  expect(await comeBack('Shae')).toBe(shae)
  expect(await comeBack(' alex ')).toBe(alex)
  await expect(comeBack('Nia')).rejects.toThrow('member_not_found')
})

it('lists everyone’s names', async () => {
  expect(await call('member_names()', [])).toEqual([])
  await pair()
  expect(await call('member_names()', [])).toEqual(['Shae', 'Alex'])
})

it('keeps the tables closed to the browser', async () => {
  await pair()
  for (const table of ['members', 'picks', 'takes']) {
    await expect(db.query(`select * from ${table}`)).rejects.toThrow('permission denied')
  }
})
