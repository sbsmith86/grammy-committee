-- The committee: people who share a ballot, their picks and their takes.
--
-- The tables are closed to the browser. The app calls the functions at the
-- bottom, and they decide what each member may see: you get someone's vote in
-- a category only after casting your own.

create table committees (
  id uuid primary key default gen_random_uuid(),
  -- Goes in the invite link. Whoever has it can join.
  invite text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  created_at timestamptz not null default now()
);

create table members (
  id uuid primary key default gen_random_uuid(),
  committee_id uuid not null references committees on delete cascade,
  name text not null check (name = trim(name) and length(name) between 1 and 20),
  -- Proves who you are, in place of a password. Only its owner ever receives it.
  token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);
create unique index members_name on members (committee_id, lower(name));

create table picks (
  member_id uuid not null references members on delete cascade,
  category smallint not null check (category between 1 and 100),
  nominee smallint not null check (nominee between 0 and 7),
  -- The member's local day when they first picked, for weekly goals and streaks.
  day date not null,
  primary key (member_id, category)
);

create table takes (
  member_id uuid not null references members on delete cascade,
  work text not null check (length(work) <= 200),
  take text not null check (take in ('no', 'maybe', 'love')),
  primary key (member_id, work)
);

alter table committees enable row level security;
alter table members enable row level security;
alter table picks enable row level security;
alter table takes enable row level security;
revoke all on committees, members, picks, takes from anon, authenticated;

-- Starts a committee with you in it. Returns your token.
create function create_committee(member_name text) returns uuid
language sql security definer set search_path = ''
as $$
  with committee as (insert into public.committees default values returning id)
  insert into public.members (committee_id, name)
  select id, trim(member_name) from committee
  returning token;
$$;

-- Adds you to the committee an invite belongs to. Returns your token.
create function join_committee(invite_code text, member_name text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  new_token uuid;
begin
  insert into public.members (committee_id, name)
  select id, trim(member_name) from public.committees where invite = invite_code
  returning token into new_token;
  if new_token is null then
    raise exception 'invite_not_found';
  end if;
  return new_token;
exception when unique_violation then
  raise exception 'name_taken';
end;
$$;

-- The names behind an invite, to show before you join.
create function preview_committee(invite_code text) returns text[]
language sql stable security definer set search_path = ''
as $$
  select coalesce(array_agg(m.name order by m.created_at), '{}')
  from public.committees c join public.members m on m.committee_id = c.id
  where c.invite = invite_code;
$$;

-- Saves your changed picks and takes, then returns everything you may see.
create function sync(member_token uuid, new_picks jsonb, new_takes jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.members;
begin
  select * into me from public.members where token = member_token;
  if me.id is null then
    raise exception 'member_not_found';
  end if;

  insert into public.picks (member_id, category, nominee, day)
  select me.id, key::smallint, (value ->> 'nominee')::smallint, (value ->> 'day')::date
  from jsonb_each(new_picks)
  on conflict (member_id, category) do update set nominee = excluded.nominee;

  insert into public.takes (member_id, work, take)
  select me.id, key, value from jsonb_each_text(new_takes)
  on conflict (member_id, work) do update set take = excluded.take;

  return jsonb_build_object(
    'me', me.id,
    'invite', (select invite from public.committees where id = me.committee_id),
    'picks', (
      select coalesce(jsonb_object_agg(category, jsonb_build_object('nominee', nominee, 'day', day)), '{}')
      from public.picks where member_id = me.id
    ),
    'takes', (
      select coalesce(jsonb_object_agg(work, take), '{}')
      from public.takes where member_id = me.id
    ),
    'members', (
      select jsonb_agg(
        jsonb_build_object(
          'id', m.id,
          'name', m.name,
          'voted', (
            select coalesce(jsonb_agg(category order by category), '[]')
            from public.picks where member_id = m.id
          )
        ) order by m.created_at, m.id
      )
      from public.members m where m.committee_id = me.committee_id
    ),
    'votes', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'member', theirs.member_id, 'category', theirs.category, 'nominee', theirs.nominee
      )), '[]')
      from public.picks theirs
      join public.members m on m.id = theirs.member_id
      join public.picks mine on mine.member_id = me.id and mine.category = theirs.category
      where m.committee_id = me.committee_id and theirs.member_id <> me.id
    )
  );
end;
$$;

grant execute on function
  create_committee(text),
  join_committee(text, text),
  preview_committee(text),
  sync(uuid, jsonb, jsonb)
to anon;
