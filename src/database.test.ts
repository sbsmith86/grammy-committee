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
  // Like Supabase, which lets the browser call every new function by default.
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    alter default privileges grant execute on functions to anon, authenticated, service_role;
  `)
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
  for (const table of ['members', 'picks', 'takes', 'reminders', 'push_keys']) {
    await expect(db.query(`select * from ${table}`)).rejects.toThrow('permission denied')
  }
})

const phone = {
  endpoint: 'https://web.push.apple.com/abc',
  keys: { p256dh: 'key', auth: 'auth' },
}
const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * 60_000).toISOString().slice(11, 16)
const settings = { days: [1, 3], timezone: 'UTC', mission: true, streak: true, last_call: false }
const saveReminders = (token: string, changes = {}, device = phone) =>
  call('save_reminders($1, $2, $3)', [token, device, { at: minutesAgo(20), ...settings, ...changes }])
async function claim() {
  await db.exec('set role service_role')
  const claimed = await call<{ day: string; settings: object; picks: object }[]>(
    'claim_reminders()',
    [],
  )
  await db.exec('set role anon')
  return claimed
}

it('hands a due device to the sender once a day, with its owner’s progress', async () => {
  const token = await join('Shae')
  await sync(token, { 1: pick(3) }, { 'song:berghain': 'love' })
  await saveReminders(token)
  expect(await claim()).toEqual([
    {
      subscription: phone,
      day: expect.stringMatching(/^\d{4}-\d\d-\d\d$/),
      settings: { days: [1, 3], mission: true, streak: true, last_call: false },
      picks: { 1: pick(3) },
      takes: { 'song:berghain': 'love' },
    },
  ])
  await saveReminders(token, { mission: false })
  expect(await claim()).toEqual([])
})

it('waits for the local time, and skips one that is long past', async () => {
  const token = await join('Shae')
  await saveReminders(token, { at: minutesAgo(-5) })
  expect(await claim()).toEqual([])
  await saveReminders(token, { at: minutesAgo(90) })
  expect(await claim()).toEqual([])
  // The same clock time in India came five and a half hours ago.
  await saveReminders(token, { timezone: 'Asia/Kolkata' })
  expect(await claim()).toEqual([])
  await saveReminders(token, { at: minutesAgo(20 - 330), timezone: 'Asia/Kolkata' })
  expect(await claim()).toHaveLength(1)
})

it('moves a device to whoever uses it now, and stops on request', async () => {
  const { shae, alex } = await pair()
  await sync(alex, { 2: pick(1) })
  await saveReminders(shae)
  await saveReminders(alex)
  expect((await claim()).map((d) => d.picks)).toEqual([{ 2: pick(1) }])
  const tablet = { ...phone, endpoint: 'https://fcm.googleapis.com/x' }
  await saveReminders(shae, {}, tablet)
  await call('stop_reminders($1)', [tablet.endpoint])
  expect(await claim()).toEqual([])
})

it('refuses unknown members, time zones and push services', async () => {
  const token = await join('Shae')
  await expect(saveReminders('00000000-0000-0000-0000-000000000000')).rejects.toThrow(
    'member_not_found',
  )
  await expect(saveReminders(token, { timezone: 'Mars' })).rejects.toThrow('time zone')
  for (const endpoint of ['http://web.push.apple.com/a', 'https://evil.com/fcm.googleapis.com/']) {
    await expect(saveReminders(token, {}, { ...phone, endpoint })).rejects.toThrow('check')
  }
})

it('keeps the sender’s functions from the browser', async () => {
  expect(await call('push_public_key()', [])).toBeNull()
  await expect(call('claim_reminders()', [])).rejects.toThrow('permission denied')
  await expect(call('push_key_pair($1, $2)', ['a', 'b'])).rejects.toThrow('permission denied')
  await db.exec('set role service_role')
  await call('push_key_pair($1, $2)', ['a', 'b'])
  expect(await call('push_key_pair($1, $2)', ['c', 'd'])).toEqual({ publicKey: 'a', privateKey: 'b' })
  await db.exec('set role anon')
  expect(await call('push_public_key()', [])).toBe('a')
})
