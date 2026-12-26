-- The committee: its members, their picks and their takes.
--
-- The tables are closed to the browser. The app calls the functions at the
-- bottom, and they decide what each member may see: you get someone's vote in
-- a category only after casting your own.

create table members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = trim(name) and length(name) between 1 and 20),
  -- Proves who you are, in place of a password. Only its owner ever receives it.
  token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);
create unique index members_name on members (lower(name));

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

alter table members enable row level security;
alter table picks enable row level security;
alter table takes enable row level security;
revoke all on members, picks, takes from anon, authenticated;

-- Adds you to the committee. Returns your token.
create function join_committee(member_name text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  new_token uuid;
begin
  insert into public.members (name) values (trim(member_name)) returning token into new_token;
  return new_token;
exception when unique_violation then
  raise exception 'name_taken';
end;
$$;

-- Everyone's names, to show before you join.
create function member_names() returns text[]
language sql stable security definer set search_path = ''
as $$
  select coalesce(array_agg(name order by created_at), '{}') from public.members;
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
      from public.members m
    ),
    'votes', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'member', theirs.member_id, 'category', theirs.category, 'nominee', theirs.nominee
      )), '[]')
      from public.picks theirs
      join public.picks mine on mine.member_id = me.id and mine.category = theirs.category
      where theirs.member_id <> me.id
    )
  );
end;
$$;

grant execute on function
  join_committee(text),
  member_names(),
  sync(uuid, jsonb, jsonb)
to anon;
