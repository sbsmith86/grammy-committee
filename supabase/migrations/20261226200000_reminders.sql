-- Reminders: which devices want one, and when.
--
-- A scheduled Netlify function (netlify/functions/remind.ts) calls
-- claim_reminders() every 15 minutes and pushes to the devices it returns.

create table reminders (
  -- The device's address at its browser maker's push service. Only known push
  -- services are allowed, so the sender can't be pointed anywhere else.
  endpoint text primary key check (
    length(endpoint) <= 1000 and
    endpoint ~ '^https://(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/'
  ),
  -- Encrypts messages so that only this device can read them.
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 100),
  member_id uuid not null references members on delete cascade,
  -- 0 is Monday.
  days smallint[] not null check (days <@ '{0,1,2,3,4,5,6}'),
  at time not null,
  timezone text not null,
  mission boolean not null,
  streak boolean not null,
  last_call boolean not null,
  -- The last local day this device was handled, so it gets one reminder a day at most.
  handled_on date
);

-- The key pair that proves to push services that a message comes from this app.
-- The sender makes it on its first run.
create table push_keys (
  only_row boolean primary key default true check (only_row),
  public_key text not null,
  private_key text not null
);

alter table reminders enable row level security;
alter table push_keys enable row level security;
revoke all on reminders, push_keys from anon, authenticated;

-- The public half of the key pair, which a browser needs to subscribe.
create function push_public_key() returns text
language sql stable security definer set search_path = ''
as $$
  select public_key from public.push_keys;
$$;

-- Turns reminders on for a device, or changes when they come.
create function save_reminders(member_token uuid, subscription jsonb, settings jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  my_id uuid;
begin
  select id into my_id from public.members where token = member_token;
  if my_id is null then
    raise exception 'member_not_found';
  end if;
  -- Fails here, not in the sender, if the time zone doesn't exist.
  perform now() at time zone (settings ->> 'timezone');

  insert into public.reminders
    (endpoint, p256dh, auth, member_id, days, at, timezone, mission, streak, last_call)
  values (
    subscription ->> 'endpoint',
    subscription #>> '{keys,p256dh}',
    subscription #>> '{keys,auth}',
    my_id,
    array(select jsonb_array_elements_text(settings -> 'days')::smallint),
    (settings ->> 'at')::time,
    settings ->> 'timezone',
    (settings ->> 'mission')::boolean,
    (settings ->> 'streak')::boolean,
    (settings ->> 'last_call')::boolean
  )
  on conflict (endpoint) do update set
    p256dh = excluded.p256dh,
    auth = excluded.auth,
    member_id = excluded.member_id,
    days = excluded.days,
    at = excluded.at,
    timezone = excluded.timezone,
    mission = excluded.mission,
    streak = excluded.streak,
    last_call = excluded.last_call;
end;
$$;

-- Turns reminders off for a device.
create function stop_reminders(device_endpoint text) returns void
language sql security definer set search_path = ''
as $$
  delete from public.reminders where endpoint = device_endpoint;
$$;

-- Stores the key pair unless there already is one, and returns the stored pair.
create function push_key_pair(new_public text, new_private text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.push_keys (public_key, private_key)
  values (new_public, new_private) on conflict do nothing;
  return (
    select jsonb_build_object('publicKey', public_key, 'privateKey', private_key)
    from public.push_keys
  );
end;
$$;

-- The devices whose reminder time came in the last hour, marked as handled for
-- that day, each with its owner's progress.
create function claim_reminders() returns jsonb
language sql security definer set search_path = ''
as $$
  with due as (
    select r.endpoint, last_time.day
    from public.reminders r,
      lateral (select now() at time zone r.timezone as local) clock,
      lateral (
        select clock.local::date - (clock.local::time < r.at)::int as day
      ) last_time
    where clock.local - (last_time.day + r.at) < interval '1 hour'
      and r.handled_on is distinct from last_time.day
  ),
  claimed as (
    update public.reminders r set handled_on = due.day
    from due where r.endpoint = due.endpoint
    returning r.*
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'subscription', jsonb_build_object(
      'endpoint', endpoint,
      'keys', jsonb_build_object('p256dh', p256dh, 'auth', auth)
    ),
    'day', handled_on,
    'settings', jsonb_build_object(
      'days', days, 'mission', mission, 'streak', streak, 'last_call', last_call
    ),
    'picks', (
      select coalesce(jsonb_object_agg(category, jsonb_build_object('nominee', nominee, 'day', day)), '{}')
      from public.picks p where p.member_id = claimed.member_id
    ),
    'takes', (
      select coalesce(jsonb_object_agg(work, take), '{}')
      from public.takes t where t.member_id = claimed.member_id
    )
  )), '[]')
  from claimed;
$$;

grant execute on function
  push_public_key(),
  save_reminders(uuid, jsonb, jsonb),
  stop_reminders(text)
to anon;

-- Only the sender, which holds the project's secret key, may call these.
revoke execute on function push_key_pair(text, text), claim_reminders()
from public, anon, authenticated;
grant execute on function push_key_pair(text, text), claim_reminders() to service_role;
