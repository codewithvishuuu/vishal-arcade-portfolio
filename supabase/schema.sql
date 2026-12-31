-- Guestbook schema (hardened).
--
-- New Supabase project: run this whole file in SQL Editor → New query → Run.
-- Existing project: run supabase/migrations/20261225_guestbook_hardening.sql
-- instead. It contains the same idempotent statements and preserves existing rows.
--
-- Security model:
--   * Direct table access is revoked from anon/authenticated; browsers only call
--     the RPCs below. No RPC ever returns user_id.
--   * Every write is scoped to auth.uid() (or the owner role for moderation),
--     keeps created_at/user_id/id immutable, and records an append-only rate event.
--   * The owner role lives in auth.users.raw_app_meta_data (server-controlled).
--   * Avatars are limited to https Google/GitHub content hosts.

begin;

create table if not exists public.guestbook_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null,
  author_avatar text not null default '',
  message text not null check (char_length(message) between 1 and 280),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.guestbook_messages
  add column if not exists hidden_at timestamptz;

create index if not exists guestbook_messages_created_at_idx
  on public.guestbook_messages (created_at desc);
create index if not exists guestbook_messages_created_at_id_idx
  on public.guestbook_messages (created_at desc, id desc);
create index if not exists guestbook_messages_public_recent_idx
  on public.guestbook_messages (created_at desc, id desc)
  where hidden_at is null;

-- Append-only write log; used only for rate limiting and pruned after one day.
create table if not exists public.guestbook_write_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null check (action in ('insert', 'update', 'delete', 'moderate')),
  created_at timestamptz not null default now()
);

create index if not exists guestbook_write_events_user_action_idx
  on public.guestbook_write_events (user_id, action, created_at desc);

alter table public.guestbook_messages enable row level security;
alter table public.guestbook_messages force row level security;
alter table public.guestbook_write_events enable row level security;
alter table public.guestbook_write_events force row level security;

revoke all on table public.guestbook_messages from public, anon, authenticated;
revoke all on table public.guestbook_write_events from public, anon, authenticated;
revoke all on sequence public.guestbook_write_events_id_seq from public, anon, authenticated;

-- Only the table-owner/service context (security definer RPCs) can touch rows.
drop policy if exists "Guestbook messages are public" on public.guestbook_messages;
drop policy if exists "Users add their own guestbook message" on public.guestbook_messages;
drop policy if exists "Users update their own guestbook message" on public.guestbook_messages;
drop policy if exists "Users delete their own guestbook message" on public.guestbook_messages;
drop policy if exists guestbook_service_owner on public.guestbook_messages;
create policy guestbook_service_owner
  on public.guestbook_messages for all to postgres
  using (true) with check (true);

drop policy if exists guestbook_write_events_service_owner on public.guestbook_write_events;
create policy guestbook_write_events_service_owner
  on public.guestbook_write_events for all to postgres
  using (true) with check (true);

-- https only, up to 1000 chars, Google/GitHub content hosts, no whitespace/quotes/backslash.
create or replace function public.guestbook_safe_avatar(p_url text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_url is not null
      and char_length(p_url) <= 1000
      and p_url ~* '^https://([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+(googleusercontent|githubusercontent)\.com(/[^[:space:]"''<>\\]*)?$'
    then p_url
    else ''
  end;
$$;

create or replace function public.guestbook_is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select coalesce(raw_app_meta_data ->> 'role', '') = 'owner'
      from auth.users
      where id = auth.uid()
    ),
    false
  );
$$;

-- Raises with the caller's user-facing message when the action is over limit;
-- otherwise appends one write event. The advisory lock serializes concurrent writes
-- from the same user and action.
create or replace function public.guestbook_check_rate(
  p_action text,
  p_limit integer,
  p_window_seconds integer,
  p_message text
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_count integer;
begin
  if v_uid is null then
    raise exception '%', 'Sign in before posting a note.';
  end if;
  if p_action not in ('insert', 'update', 'delete', 'moderate') or p_limit < 1 or p_window_seconds < 1 then
    raise exception 'Invalid rate limit configuration.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_uid::text || ':' || p_action, 0));

  delete from public.guestbook_write_events
    where user_id = v_uid and created_at < now() - interval '1 day';

  select count(*)::integer into v_count
    from public.guestbook_write_events
    where user_id = v_uid
      and action = p_action
      and created_at > now() - make_interval(secs => p_window_seconds);

  if v_count >= p_limit then
    raise exception '%', p_message;
  end if;

  insert into public.guestbook_write_events (user_id, action)
    values (v_uid, p_action);
end;
$$;

-- Shared projection: strips user_id/email, sanitizes avatars, and only reveals
-- hidden notes to the owner.
create or replace function public.guestbook_projection(p_id uuid)
returns table (
  id uuid,
  author_name text,
  author_avatar text,
  message text,
  created_at timestamptz,
  updated_at timestamptz,
  hidden boolean,
  mine boolean,
  total_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with caller as (
    select auth.uid() as uid, public.guestbook_is_owner() as owner
  ),
  visible as (
    select m.*
    from public.guestbook_messages m, caller c
    where m.hidden_at is null or c.owner
  ),
  total as (
    select count(*)::bigint as n from visible
  )
  select
    m.id,
    m.author_name,
    public.guestbook_safe_avatar(m.author_avatar) as author_avatar,
    m.message,
    m.created_at,
    m.updated_at,
    (m.hidden_at is not null) as hidden,
    coalesce(m.user_id = c.uid, false) as mine,
    t.n as total_count
  from visible m, caller c, total t
  where m.id = p_id;
$$;

create or replace function public.guestbook_list(
  p_limit integer default 10,
  p_before_created_at timestamptz default null,
  p_before_id uuid default null
)
returns table (
  id uuid,
  author_name text,
  author_avatar text,
  message text,
  created_at timestamptz,
  updated_at timestamptz,
  hidden boolean,
  mine boolean,
  total_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with caller as (
    select auth.uid() as uid, public.guestbook_is_owner() as owner
  ),
  visible as (
    select m.*
    from public.guestbook_messages m, caller c
    where m.hidden_at is null or c.owner
  ),
  total as (
    select count(*)::bigint as n from visible
  )
  select
    m.id,
    m.author_name,
    public.guestbook_safe_avatar(m.author_avatar) as author_avatar,
    m.message,
    m.created_at,
    m.updated_at,
    (m.hidden_at is not null) as hidden,
    coalesce(m.user_id = c.uid, false) as mine,
    t.n as total_count
  from visible m, caller c, total t
  where (
    p_before_created_at is null or p_before_id is null
    or (m.created_at, m.id) < (p_before_created_at, p_before_id)
  )
  order by m.created_at desc, m.id desc
  limit greatest(1, least(coalesce(p_limit, 10), 50));
$$;

create or replace function public.guestbook_signers()
returns table (author_name text, author_avatar text)
language sql
stable
security definer
set search_path = ''
as $$
  with recent as (
    select m.author_name, m.author_avatar, m.created_at
    from public.guestbook_messages m
    where m.hidden_at is null
    order by m.created_at desc
    limit 50
  ),
  distinct_signers as (
    select distinct on (lower(r.author_name))
      r.author_name, r.author_avatar, r.created_at
    from recent r
    order by lower(r.author_name), r.created_at desc
  )
  select s.author_name, public.guestbook_safe_avatar(s.author_avatar) as author_avatar
  from distinct_signers s
  order by s.created_at desc
  limit 4;
$$;

-- Copies the author's public Google profile server-side, validates content, and
-- prevents clients from rewriting id, owner, created_at, or another user's row.
create or replace function public.guestbook_sync_author()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile jsonb;
  display_name text;
  avatar_url text;
  v_uid uuid := auth.uid();
  refresh_author boolean := false;
begin
  if v_uid is null then
    raise exception 'Sign in before posting a note.';
  end if;

  if tg_op = 'INSERT' then
    new.user_id := v_uid;
    new.created_at := now();
    new.updated_at := now();
    new.hidden_at := null;
    refresh_author := true;
  elsif tg_op = 'UPDATE' then
    if old.user_id <> v_uid and not public.guestbook_is_owner() then
      raise exception 'You can only change your own note.' using errcode = '42501';
    end if;
    new.id := old.id;
    new.user_id := old.user_id;
    new.created_at := old.created_at;
    new.updated_at := now();
    refresh_author := old.user_id = v_uid;
  else
    raise exception 'Unsupported guestbook operation.';
  end if;

  new.message := btrim(coalesce(new.message, ''), E' \t\n\r');
  if char_length(new.message) < 1 or char_length(new.message) > 280 then
    raise exception 'Message must be between 1 and 280 characters.';
  end if;
  if translate(new.message, E'\n\r\t', '') ~ '[[:cntrl:]]' then
    raise exception 'That message contains unsupported characters.';
  end if;

  if refresh_author then
    select coalesce(raw_user_meta_data, '{}'::jsonb)
      into profile
      from auth.users
      where id = v_uid;
    profile := coalesce(profile, '{}'::jsonb);

    display_name := coalesce(
      nullif(profile ->> 'full_name', ''),
      nullif(profile ->> 'name', ''),
      'Google user'
    );
    display_name := btrim(regexp_replace(display_name, '[[:cntrl:]]+', ' ', 'g'));
    display_name := btrim(regexp_replace(display_name, '[[:space:]]+', ' ', 'g'));
    if display_name = '' then
      display_name := 'Google user';
    end if;

    avatar_url := coalesce(profile ->> 'avatar_url', '');
    new.author_name := left(display_name, 80);
    new.author_avatar := public.guestbook_safe_avatar(avatar_url);
  else
    new.author_name := old.author_name;
    new.author_avatar := old.author_avatar;
  end if;

  if tg_op = 'INSERT' then
    if exists (
      select 1
      from public.guestbook_messages m
      where m.user_id = v_uid
        and m.message = new.message
        and m.created_at > now() - interval '5 seconds'
    ) then
      raise exception 'This note was already posted. Try a different message.';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.guestbook_safe_avatar(text) from public, anon, authenticated;
revoke all on function public.guestbook_is_owner() from public, anon, authenticated;
revoke all on function public.guestbook_check_rate(text, integer, integer, text) from public, anon, authenticated;
revoke all on function public.guestbook_projection(uuid) from public, anon, authenticated;
revoke all on function public.guestbook_sync_author() from public, anon, authenticated;

drop trigger if exists guestbook_sync_author on public.guestbook_messages;
create trigger guestbook_sync_author
  before insert or update on public.guestbook_messages
  for each row execute function public.guestbook_sync_author();

create or replace function public.guestbook_post(p_message text)
returns table (
  id uuid,
  author_name text,
  author_avatar text,
  message text,
  created_at timestamptz,
  updated_at timestamptz,
  hidden boolean,
  mine boolean,
  total_count bigint
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in before posting a note.';
  end if;

  perform public.guestbook_check_rate('insert', 5, 60, 'Too many notes. Try again in a minute.');

  insert into public.guestbook_messages as inserted (user_id, author_name, author_avatar, message)
    values (auth.uid(), 'Google user', '', p_message)
    returning inserted.id into v_id;

  return query
    select p.id, p.author_name, p.author_avatar, p.message, p.created_at, p.updated_at, p.hidden, p.mine, p.total_count
    from public.guestbook_projection(v_id) p;
end;
$$;

create or replace function public.guestbook_update(p_id uuid, p_message text)
returns table (
  id uuid,
  author_name text,
  author_avatar text,
  message text,
  created_at timestamptz,
  updated_at timestamptz,
  hidden boolean,
  mine boolean,
  total_count bigint
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in before posting a note.';
  end if;

  perform 1
    from public.guestbook_messages m
    where m.id = p_id and m.user_id = auth.uid()
    for update;
  if not found then
    raise exception 'You can only change your own note.' using errcode = '42501';
  end if;

  perform public.guestbook_check_rate('update', 10, 60, 'Too many changes. Try again in a minute.');

  update public.guestbook_messages m
    set message = p_message
    where m.id = p_id;

  return query
    select p.id, p.author_name, p.author_avatar, p.message, p.created_at, p.updated_at, p.hidden, p.mine, p.total_count
    from public.guestbook_projection(p_id) p;
end;
$$;

create or replace function public.guestbook_delete(p_id uuid)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in before posting a note.';
  end if;

  perform 1
    from public.guestbook_messages m
    where m.id = p_id and m.user_id = auth.uid()
    for update;
  if not found then
    raise exception 'That note no longer exists or cannot be removed.' using errcode = '42501';
  end if;

  perform public.guestbook_check_rate('delete', 10, 60, 'Too many changes. Try again in a minute.');

  delete from public.guestbook_messages m where m.id = p_id;
  return true;
end;
$$;

create or replace function public.guestbook_moderate(p_id uuid, p_hidden boolean)
returns table (
  id uuid,
  author_name text,
  author_avatar text,
  message text,
  created_at timestamptz,
  updated_at timestamptz,
  hidden boolean,
  mine boolean,
  total_count bigint
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.guestbook_is_owner() then
    raise exception 'Only the owner can moderate notes.' using errcode = '42501';
  end if;
  if p_hidden is null then
    raise exception 'Choose whether to hide the note.';
  end if;

  perform 1
    from public.guestbook_messages m
    where m.id = p_id
    for update;
  if not found then
    raise exception 'That note no longer exists.';
  end if;

  perform public.guestbook_check_rate('moderate', 120, 60, 'Too many moderation changes. Try again in a minute.');

  update public.guestbook_messages m
    set hidden_at = case when p_hidden then coalesce(m.hidden_at, now()) else null end
    where m.id = p_id;

  return query
    select p.id, p.author_name, p.author_avatar, p.message, p.created_at, p.updated_at, p.hidden, p.mine, p.total_count
    from public.guestbook_projection(p_id) p;
end;
$$;

revoke all on function public.guestbook_list(integer, timestamptz, uuid) from public, anon, authenticated;
grant execute on function public.guestbook_list(integer, timestamptz, uuid) to anon, authenticated;

revoke all on function public.guestbook_signers() from public, anon, authenticated;
grant execute on function public.guestbook_signers() to anon, authenticated;

revoke all on function public.guestbook_post(text) from public, anon, authenticated;
grant execute on function public.guestbook_post(text) to authenticated;

revoke all on function public.guestbook_update(uuid, text) from public, anon, authenticated;
grant execute on function public.guestbook_update(uuid, text) to authenticated;

revoke all on function public.guestbook_delete(uuid) from public, anon, authenticated;
grant execute on function public.guestbook_delete(uuid) to authenticated;

revoke all on function public.guestbook_moderate(uuid, boolean) from public, anon, authenticated;
grant execute on function public.guestbook_moderate(uuid, boolean) to authenticated;

commit;

-- Ask PostgREST to pick up the new RPCs immediately (harmless elsewhere).
notify pgrst, 'reload schema';
