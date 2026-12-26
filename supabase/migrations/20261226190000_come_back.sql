-- Lets a member back in, on any device, by name alone. Anyone with the site's
-- address can therefore open anyone's ballot: the committee trusts each other.
create function come_back(member_name text) returns uuid
language plpgsql stable security definer set search_path = ''
as $$
declare
  their_token uuid;
begin
  select token into their_token from public.members where lower(name) = lower(trim(member_name));
  if their_token is null then
    raise exception 'member_not_found';
  end if;
  return their_token;
end;
$$;

grant execute on function come_back(text) to anon;
