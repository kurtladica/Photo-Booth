-- K-BOOTH · asynchronous long-distance photobooth
-- Run this file once in the Supabase SQL editor (Dashboard → SQL → New query).
-- It creates the tables, the RPC functions, the private photo bucket and all
-- Row Level Security policies. It is safe to run again: every object is
-- created with IF NOT EXISTS / OR REPLACE and policies are dropped first.

create extension if not exists pgcrypto;

/* ------------------------------------------------------------------ */
/* Tables                                                             */
/* ------------------------------------------------------------------ */

create table if not exists public.booth_sessions (
  id               text primary key check (id ~ '^[A-Z0-9]{6}$'),
  template_id      text not null check (template_id ~ '^[a-z0-9-]{2,40}$'),
  p1_name          text not null check (char_length(btrim(p1_name)) between 1 and 24),
  p2_name          text check (p2_name is null or char_length(btrim(p2_name)) between 1 and 24),
  p1_photo_path    text,
  p2_photo_path    text,
  status           text not null default 'WAITING_FOR_PARTNER_1'
                     check (status in ('WAITING_FOR_PARTNER_1', 'WAITING_FOR_PARTNER_2', 'COMPLETED', 'EXPIRED')),
  host_token_hash  text not null,
  join_token_hash  text not null,
  created_at       timestamptz not null default now(),
  completed_at     timestamptz,
  expires_at       timestamptz not null default now() + interval '14 days'
);

create index if not exists booth_sessions_expires_idx on public.booth_sessions (expires_at);

-- Who made the booth. Used to limit how many new booths one visitor can make.
alter table public.booth_sessions add column if not exists created_by uuid default auth.uid();
create index if not exists booth_sessions_created_by_idx on public.booth_sessions (created_by, created_at desc);

-- One row per person who proved they hold a session token.
-- Storage policies use it, so a photo can only be uploaded or read by the
-- two people who belong to that session.
create table if not exists public.session_viewers (
  session_id text not null references public.booth_sessions (id) on delete cascade,
  user_id    uuid not null,
  role       text not null check (role in ('host', 'guest')),
  created_at timestamptz not null default now(),
  primary key (session_id, user_id)
);

alter table public.booth_sessions enable row level security;
alter table public.session_viewers enable row level security;

-- The token hashes are never readable: the viewer table has RLS on and no
-- policies, and all writes happen inside SECURITY DEFINER functions.
-- The read policy is created after the helper functions below, because it
-- calls public.booth_is_viewer().

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

create or replace function public.booth_token_role(p_id text, p_token text)
returns text
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  s public.booth_sessions;
  h text := encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
begin
  select * into s from public.booth_sessions where id = p_id;
  if not found then return null; end if;
  if s.host_token_hash = h then return 'host'; end if;
  if s.join_token_hash = h then return 'guest'; end if;
  return null;
end;
$$;

-- These two helpers are SECURITY DEFINER so a storage policy can check the
-- viewer table without giving anon any direct access to it.
create or replace function public.booth_is_viewer(p_id text)
returns boolean
language sql
security definer
stable
set search_path = public, extensions, pg_temp
as $$
  select exists (
    select 1 from public.session_viewers v
    where v.session_id = p_id and v.user_id = auth.uid()
  );
$$;

create or replace function public.booth_can_upload(p_id text, p_role text)
returns boolean
language sql
security definer
stable
set search_path = public, extensions, pg_temp
as $$
  select exists (
    select 1 from public.session_viewers v
    join public.booth_sessions s on s.id = v.session_id
    where v.session_id = p_id and v.user_id = auth.uid() and v.role = p_role
      and s.expires_at > now()
      and s.status in ('WAITING_FOR_PARTNER_1', 'WAITING_FOR_PARTNER_2')
      and case p_role
            when 'host'  then s.p1_photo_path is null
            when 'guest' then s.p2_photo_path is null
            else false
          end
  );
$$;

-- Read your own sessions only (needed for Realtime updates).
drop policy if exists booth_session_read on public.booth_sessions;
create policy booth_session_read on public.booth_sessions
  for select to authenticated
  using (public.booth_is_viewer(id));
-- The policy decides which rows; signed-in visitors also need the table
-- privilege, or the read and the Realtime subscription are refused.
grant select on public.booth_sessions to authenticated;

create or replace function public.booth_view(p_id text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_view jsonb;
begin
  -- Only the two people who proved a token for this booth can read it.
  if not public.booth_is_viewer(p_id) then
    raise exception 'This session does not belong to you.';
  end if;
  select jsonb_build_object(
    'sessionId',   id,
    'templateId',  template_id,
    'p1Name',      p1_name,
    'p2Name',      p2_name,
    'p1Photo',     p1_photo_path,
    'p2Photo',     p2_photo_path,
    'status', case
                when status <> 'COMPLETED' and expires_at < now() then 'EXPIRED'
                else status
              end,
    'createdAt',   created_at,
    'completedAt', completed_at,
    'expiresAt',   expires_at
  )
    into v_view
    from public.booth_sessions
   where id = p_id;
  return v_view;
end;
$$;

/* ------------------------------------------------------------------ */
/* RPC: create a session (Partner 1)                                  */
/* ------------------------------------------------------------------ */

create or replace function public.booth_create(p_template text, p_p1_name text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_id    text;
  v_host  text := encode(gen_random_bytes(24), 'hex');
  v_join  text := encode(gen_random_bytes(24), 'hex');
  v_try   integer := 0;
begin
  if auth.uid() is null then
    raise exception 'Sign-in required. Enable anonymous sign-ins in Supabase Auth.';
  end if;
  if p_template is null or p_template !~ '^[a-z0-9-]{2,40}$' then
    raise exception 'Choose a template first.';
  end if;
  if p_p1_name is null or char_length(btrim(p_p1_name)) = 0 then
    raise exception 'Add your name first.';
  end if;
  -- Fair use: six new booths per visitor per hour.
  if (select count(*) from public.booth_sessions
       where created_by = auth.uid() and created_at > now() - interval '1 hour') >= 6 then
    raise exception 'Too many new booths from this device. Wait an hour, or open an existing booth.';
  end if;

  loop
    v_id := '';
    for i in 1..6 loop
      v_id := v_id || substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1);
    end loop;
    exit when not exists (select 1 from public.booth_sessions where id = v_id);
    v_try := v_try + 1;
    if v_try > 20 then raise exception 'Could not make a session id. Try again.'; end if;
  end loop;

  insert into public.booth_sessions (id, template_id, p1_name, host_token_hash, join_token_hash, status, created_by)
  values (v_id, p_template, btrim(p_p1_name),
          encode(digest(v_host, 'sha256'), 'hex'),
          encode(digest(v_join, 'sha256'), 'hex'),
          'WAITING_FOR_PARTNER_1', auth.uid());

  insert into public.session_viewers (session_id, user_id, role)
  values (v_id, auth.uid(), 'host')
  on conflict (session_id, user_id) do update set role = 'host';

  return jsonb_build_object(
    'sessionId', v_id,
    'hostToken', v_host,
    'joinToken', v_join,
    'status',    'WAITING_FOR_PARTNER_1'
  );
end;
$$;

/* ------------------------------------------------------------------ */
/* RPC: open a session with a token (both partners, any device)       */
/* ------------------------------------------------------------------ */

create or replace function public.booth_open(p_id text, p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_role text := public.booth_token_role(p_id, p_token);
begin
  if auth.uid() is null then
    raise exception 'Sign-in required. Enable anonymous sign-ins in Supabase Auth.';
  end if;
  if v_role is null then
    raise exception 'This invitation link is not valid.';
  end if;
  -- The link only works after Partner 1 saved a photo.
  if v_role = 'guest' and (select p1_photo_path from public.booth_sessions where id = p_id) is null then
    raise exception 'This booth is not ready yet. Ask your partner to save their photo first.';
  end if;

  insert into public.session_viewers (session_id, user_id, role)
  values (p_id, auth.uid(), v_role)
  on conflict (session_id, user_id) do update set role = excluded.role;

  return public.booth_view(p_id) || jsonb_build_object('role', v_role);
end;
$$;

/* ------------------------------------------------------------------ */
/* RPC: Partner 2 saves their name (before the photo)                 */
/* ------------------------------------------------------------------ */

create or replace function public.booth_join(p_id text, p_token text, p_p2_name text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_role text := public.booth_token_role(p_id, p_token);
begin
  if auth.uid() is null then
    raise exception 'Sign-in required. Enable anonymous sign-ins in Supabase Auth.';
  end if;
  if v_role is null then
    raise exception 'This invitation link is not valid.';
  end if;
  if (select p1_photo_path from public.booth_sessions where id = p_id) is null then
    raise exception 'This booth is not ready yet. Ask your partner to save their photo first.';
  end if;
  if p_p2_name is null or char_length(btrim(p_p2_name)) = 0 then
    raise exception 'Add your name first.';
  end if;

  insert into public.session_viewers (session_id, user_id, role)
  values (p_id, auth.uid(), v_role)
  on conflict (session_id, user_id) do update set role = excluded.role;

  update public.booth_sessions
     set p2_name = btrim(p_p2_name)
   where id = p_id
     and status in ('WAITING_FOR_PARTNER_1', 'WAITING_FOR_PARTNER_2');

  return public.booth_view(p_id) || jsonb_build_object('role', v_role);
end;
$$;

/* ------------------------------------------------------------------ */
/* RPC: attach an uploaded photo to its slot                          */
/* ------------------------------------------------------------------ */

create or replace function public.booth_attach(
  p_id text,
  p_token text,
  p_role text,
  p_path text,
  p_bytes integer,
  p_mime text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_role text := public.booth_token_role(p_id, p_token);
  s public.booth_sessions;
begin
  if auth.uid() is null then
    raise exception 'Sign-in required. Enable anonymous sign-ins in Supabase Auth.';
  end if;
  if v_role is null or v_role <> p_role then
    raise exception 'This session does not belong to you.';
  end if;
  if p_mime is null or p_mime not in ('image/jpeg', 'image/png', 'image/webp') then
    raise exception 'Only JPEG, PNG or WebP photos are accepted.';
  end if;
  if p_bytes is null or p_bytes < 1024 or p_bytes > 8388608 then
    raise exception 'The photo must be between 1 KB and 8 MB.';
  end if;
  if p_path is null or p_path !~ ('^' || p_id || '/' || p_role || '/[a-f0-9]{16,64}\.(jpg|jpeg|png|webp)$') then
    raise exception 'The photo path is not valid for this session.';
  end if;

  select * into s from public.booth_sessions where id = p_id for update;
  if not found then raise exception 'Session not found.'; end if;

  -- A valid token holder becomes a viewer here too, so booth_view can return
  -- the current state even if this device skipped booth_open.
  insert into public.session_viewers (session_id, user_id, role)
  values (p_id, auth.uid(), v_role)
  on conflict (session_id, user_id) do update set role = excluded.role;

  if s.status = 'COMPLETED' then
    return public.booth_view(p_id);
  end if;
  if s.expires_at < now() then
    update public.booth_sessions set status = 'EXPIRED' where id = p_id and status <> 'COMPLETED';
    raise exception 'This session has expired.';
  end if;
  if p_role = 'guest' and s.p1_photo_path is null then
    raise exception 'This booth is not ready yet. Ask your partner to save their photo first.';
  end if;

  -- Idempotent: the same photo saved twice, or an upload that succeeded but
  -- whose RPC call was interrupted, returns the current state.
  if p_role = 'host' then
    if s.p1_photo_path is not null and s.p1_photo_path <> p_path then
      raise exception 'Your photo is already saved. Use the invitation link to share it.';
    end if;
    update public.booth_sessions set p1_photo_path = p_path where id = p_id;
  else
    if s.p2_photo_path is not null and s.p2_photo_path <> p_path then
      raise exception 'Your photo is already saved.';
    end if;
    update public.booth_sessions set p2_photo_path = p_path where id = p_id;
  end if;

  update public.booth_sessions
     set status = case
                    when p1_photo_path is not null and p2_photo_path is not null then 'COMPLETED'
                    when p1_photo_path is not null then 'WAITING_FOR_PARTNER_2'
                    else 'WAITING_FOR_PARTNER_1'
                  end,
         completed_at = case
                          when p1_photo_path is not null and p2_photo_path is not null
                            then coalesce(completed_at, now())
                          else completed_at
                        end
   where id = p_id;

  return public.booth_view(p_id);
end;
$$;

/* ------------------------------------------------------------------ */
/* RPC: expire old sessions                                           */
/* ------------------------------------------------------------------ */

create or replace function public.booth_expire()
returns integer
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  n integer;
begin
  update public.booth_sessions
     set status = 'EXPIRED'
   where status in ('WAITING_FOR_PARTNER_1', 'WAITING_FOR_PARTNER_2')
     and expires_at < now();
  get diagnostics n = row_count;
  return n;
end;
$$;

-- Helper functions are for the database policies and the functions above.
-- Revoke from PUBLIC too: by default PostgreSQL lets every role call a new
-- function, and revoking only from anon/authenticated leaves PUBLIC in place.
revoke all on function public.booth_expire() from public, anon, authenticated;

revoke all on function public.booth_create(text, text) from public, anon;
grant execute on function public.booth_create(text, text) to authenticated;
revoke all on function public.booth_open(text, text) from public, anon;
grant execute on function public.booth_open(text, text) to authenticated;
revoke all on function public.booth_join(text, text, text) from public, anon;
grant execute on function public.booth_join(text, text, text) to authenticated;
revoke all on function public.booth_attach(text, text, text, text, integer, text) from public, anon;
grant execute on function public.booth_attach(text, text, text, text, integer, text) to authenticated;
revoke all on function public.booth_view(text) from public, anon, authenticated;
revoke all on function public.booth_token_role(text, text) from public, anon, authenticated;
revoke all on function public.booth_is_viewer(text) from public, anon;
grant execute on function public.booth_is_viewer(text) to authenticated;
revoke all on function public.booth_can_upload(text, text) from public, anon;
grant execute on function public.booth_can_upload(text, text) to authenticated;

/* ------------------------------------------------------------------ */
/* Storage: private bucket for the two photos                         */
/* ------------------------------------------------------------------ */

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('session-photos', 'session-photos', false, 8388608,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = 8388608,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists booth_photo_insert on storage.objects;
create policy booth_photo_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'session-photos'
    and public.booth_can_upload((storage.foldername(name))[1], (storage.foldername(name))[2])
  );

drop policy if exists booth_photo_read on storage.objects;
create policy booth_photo_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'session-photos'
    and public.booth_is_viewer((storage.foldername(name))[1])
  );

-- No update policy: a saved photo can never be replaced. A delete is
-- allowed for the two people in the booth, so "Delete our photos now" works.
drop policy if exists booth_photo_delete on storage.objects;
create policy booth_photo_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'session-photos'
    and public.booth_is_viewer((storage.foldername(name))[1])
  );

/* ------------------------------------------------------------------ */
/* Realtime (status updates)                                          */
/* ------------------------------------------------------------------ */

do $$
begin
  alter publication supabase_realtime add table public.booth_sessions;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;

/* ------------------------------------------------------------------ */
/* Expire old sessions every hour (pg_cron)                           */
/* ------------------------------------------------------------------ */

do $$
begin
  create extension if not exists pg_cron;
  -- Same job name updates the existing schedule, so this is safe to re-run.
  perform cron.schedule('booth-expire', '17 * * * *', 'select public.booth_expire();');
exception
  when others then
    raise notice 'pg_cron is not available: schedule public.booth_expire() yourself.';
end;
$$;

/* ------------------------------------------------------------------ */
/* Usage counts (no photos, no names)                                 */
/* ------------------------------------------------------------------ */

create table if not exists public.booth_events (
  id         bigserial primary key,
  name       text not null check (name ~ '^[a-z0-9_]{3,32}$'),
  session_id text check (session_id is null or session_id ~ '^[A-Z0-9]{6}$'),
  created_at timestamptz not null default now()
);
create index if not exists booth_events_name_idx on public.booth_events (name, created_at desc);

alter table public.booth_events enable row level security;
drop policy if exists booth_event_insert on public.booth_events;
create policy booth_event_insert on public.booth_events
  for insert to authenticated
  with check (true);

grant insert on public.booth_events to authenticated;
grant usage, select on sequence public.booth_events_id_seq to authenticated;

-- The stats passphrase hash lives here. The table has RLS on and no
-- policies, so only the SECURITY DEFINER function below can read it.
create table if not exists public.booth_secrets (
  id          text primary key,
  secret_hash text not null
);
alter table public.booth_secrets enable row level security;
revoke all on public.booth_secrets from public, anon, authenticated;

-- Funnel counts for the small private dashboard (stats.html).
-- Only totals leave the database: no photo, name or session id.
-- A passphrase is required. Set or change it with:
--   insert into public.booth_secrets (id, secret_hash)
--   values ('funnel', encode(digest('YOUR-PASSPHRASE', 'sha256'), 'hex'))
--   on conflict (id) do update set secret_hash = excluded.secret_hash;
drop function if exists public.booth_funnel(integer);
create or replace function public.booth_funnel(p_days integer default 30, p_key text default null)
returns table (name text, events bigint)
language plpgsql
security definer
stable
set search_path = public, extensions, pg_temp
as $$
declare
  v_hash text;
begin
  select s.secret_hash into v_hash from public.booth_secrets s where s.id = 'funnel';
  if v_hash is null or p_key is null
     or encode(digest(p_key, 'sha256'), 'hex') <> v_hash then
    raise exception 'Stats access is not allowed.';
  end if;
  return query
    select e.name, count(*) as events
      from public.booth_events e
     where e.created_at > now() - make_interval(days => greatest(1, least(365, coalesce(p_days, 30))))
     group by e.name
     order by count(*) desc;
end;
$$;

revoke all on function public.booth_funnel(integer, text) from public, anon, authenticated;
grant execute on function public.booth_funnel(integer, text) to anon, authenticated;

/* ------------------------------------------------------------------ */
/* Error notes (no photos, names or links)                            */
/* ------------------------------------------------------------------ */

-- A small log of unexpected script errors, so problems after a release can
-- be found. The browser sends only the error text, the file and the page path.
create table if not exists public.booth_errors (
  id         bigserial primary key,
  created_at timestamptz not null default now(),
  page       text check (page is null or char_length(page) <= 40),
  message    text not null check (char_length(message) between 1 and 500),
  source     text check (source is null or char_length(source) <= 200),
  line       integer,
  user_id    uuid
);
create index if not exists booth_errors_created_idx on public.booth_errors (created_at desc);
alter table public.booth_errors enable row level security;
revoke all on public.booth_errors from public, anon, authenticated;

create or replace function public.booth_log_error(
  p_page text,
  p_message text,
  p_source text default null,
  p_line integer default null
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_count integer;
begin
  -- Only signed-in visitors can send a note, at most 20 per hour each.
  if v_uid is null then return false; end if;
  select count(*) into v_count
    from public.booth_errors
   where user_id = v_uid and created_at > now() - interval '1 hour';
  if v_count >= 20 then return false; end if;
  insert into public.booth_errors (page, message, source, line, user_id)
  values (
    left(coalesce(p_page, ''), 40),
    left(coalesce(nullif(btrim(p_message), ''), 'Unknown error'), 500),
    left(coalesce(p_source, ''), 200),
    case when p_line between 0 and 100000000 then p_line else null end,
    v_uid
  );
  return true;
end;
$$;

revoke all on function public.booth_log_error(text, text, text, integer) from public, anon, authenticated;
grant execute on function public.booth_log_error(text, text, text, integer) to authenticated;

-- Delete a booth and both photo rows now, for either partner.
create or replace function public.booth_delete(p_id text, p_token text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text := public.booth_token_role(p_id, p_token);
begin
  if v_role is null then
    raise exception 'This link does not belong to the booth.';
  end if;
  delete from public.booth_events where session_id = p_id;
  delete from public.booth_sessions where id = p_id;
  return true;
end;
$$;

revoke all on function public.booth_delete(text, text) from public;
grant execute on function public.booth_delete(text, text) to anon, authenticated;

/* ------------------------------------------------------------------ */
/* Service role needs table rights for the cleanup function           */
/* (RLS is bypassed, but the grant is still required)                 */
/* ------------------------------------------------------------------ */

grant select, insert, update, delete on public.booth_sessions to service_role;
grant select, insert, update, delete on public.session_viewers to service_role;
grant select, insert, delete on public.booth_events to service_role;
grant select on public.booth_secrets to service_role;
grant select on public.booth_errors to service_role;
grant usage, select on all sequences in schema public to service_role;

/* ------------------------------------------------------------------ */
/* Hourly cleanup of old booths and their photos                      */
/* ------------------------------------------------------------------ */
/* The Edge Function supabase/functions/booth-purge/index.ts deletes a
 * booth, both photos and its usage events when expires_at is more than 24
 * hours in the past.
 * Schedule it once per project (needs pg_cron and pg_net). Replace the
 * anon key and the project ref if you start a new project:
 *
 *   select cron.schedule('booth-purge', '42 * * * *', $cron$
 *     select net.http_post(
 *       url := 'https://<PROJECT-REF>.supabase.co/functions/v1/booth-purge',
 *       headers := jsonb_build_object('Content-Type', 'application/json',
 *                                     'Authorization', 'Bearer <ANON-KEY>'),
 *       body := '{}'::jsonb,
 *       timeout_milliseconds := 30000);
 *   $cron$);
 */
