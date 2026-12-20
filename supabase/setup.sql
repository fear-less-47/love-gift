-- =====================================================================
--  LOVE GIFT — Supabase setup
--  Paste ALL of this into Supabase → SQL Editor → New query → Run.
--  Safe to run again.
-- =====================================================================

-- ---------- tables ----------
create table if not exists public.access_codes (
  code        text primary key,
  note        text,
  created_at  timestamptz not null default now(),
  used_at     timestamptz,
  gift_id     text
);

create table if not exists public.gifts (
  id           text primary key,
  code         text references public.access_codes(code) on delete set null,
  status       text not null default 'draft',      -- draft | published
  public_data  jsonb,                               -- things shown before the lock
  secret       jsonb,                               -- encrypted with the passkey
  created_at   timestamptz not null default now(),
  published_at timestamptz
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.access_codes enable row level security;
alter table public.gifts        enable row level security;
alter table public.admins       enable row level security;

-- table permissions (new projects don't grant these automatically);
-- the row-level security rules below still decide who sees what
revoke all on public.access_codes, public.gifts, public.admins from anon;
grant select, insert, update, delete on public.access_codes to authenticated;
grant select, delete on public.gifts to authenticated;

-- ---------- helpers ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.norm_code(p text) returns text
language sql immutable as $$ select upper(regexp_replace(coalesce(p,''), '\s', '', 'g')); $$;

create or replace function public.is_draft_gift(p_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.gifts where id = p_id and status = 'draft');
$$;

-- ---------- admin rules (only you, signed in on admin.html) ----------
drop policy if exists "admin all codes" on public.access_codes;
create policy "admin all codes" on public.access_codes
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin read gifts" on public.gifts;
create policy "admin read gifts" on public.gifts
  for select to authenticated using (public.is_admin());

drop policy if exists "admin delete gifts" on public.gifts;
create policy "admin delete gifts" on public.gifts
  for delete to authenticated using (public.is_admin());
-- Visitors get NO direct table access. They can only use the functions below.

-- ---------- functions used by the website ----------
-- 1. Is this access code usable?  → 'ok' | 'used' | 'invalid'
create or replace function public.check_code(p_code text) returns text
language plpgsql stable security definer set search_path = public as $$
declare v record;
begin
  select * into v from public.access_codes where code = public.norm_code(p_code);
  if not found then return 'invalid'; end if;
  if v.used_at is not null then return 'used'; end if;
  return 'ok';
end $$;

-- 2. Start (or continue) a draft gift for a code → returns gift id
create or replace function public.start_gift(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare v record; v_id text;
begin
  select * into v from public.access_codes where code = public.norm_code(p_code) for update;
  if not found then raise exception 'invalid_code'; end if;
  if v.used_at is not null then raise exception 'code_used'; end if;
  select id into v_id from public.gifts where code = v.code and status = 'draft' limit 1;
  if v_id is null then
    v_id := substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);
    insert into public.gifts (id, code) values (v_id, v.code);
  end if;
  return v_id;
end $$;

-- 3. Publish the gift and use up the code
create or replace function public.finish_gift(p_code text, p_id text, p_public jsonb, p_secret jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare v record;
begin
  select * into v from public.access_codes where code = public.norm_code(p_code) for update;
  if not found then raise exception 'invalid_code'; end if;
  if v.used_at is not null then raise exception 'code_used'; end if;
  if not exists (select 1 from public.gifts where id = p_id and code = v.code and status = 'draft') then
    raise exception 'gift_not_draft';
  end if;
  if length(p_public::text) > 100000 or length(p_secret::text) > 200000 then raise exception 'too_large'; end if;
  update public.gifts set public_data = p_public, secret = p_secret, status = 'published', published_at = now() where id = p_id;
  update public.access_codes set used_at = now(), gift_id = p_id where code = v.code;
  return p_id;
end $$;

-- 4. Read one published gift by its id (for the partner's link)
create or replace function public.get_gift(p_id text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('public', public_data, 'secret', secret)
  from public.gifts where id = p_id and status = 'published';
$$;

grant execute on function public.check_code(text), public.start_gift(text),
  public.finish_gift(text, text, jsonb, jsonb), public.get_gift(text) to anon, authenticated;

-- ---------- file storage ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('gifts', 'gifts', true, 10485760)          -- 10 MB per file
on conflict (id) do update set public = true, file_size_limit = 10485760;

-- uploads only allowed into a gift that is still a draft
drop policy if exists "upload to draft gift" on storage.objects;
create policy "upload to draft gift" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'gifts' and public.is_draft_gift((storage.foldername(name))[1]));

drop policy if exists "admin list gift files" on storage.objects;
create policy "admin list gift files" on storage.objects
  for select to authenticated using (bucket_id = 'gifts' and public.is_admin());

drop policy if exists "admin delete gift files" on storage.objects;
create policy "admin delete gift files" on storage.objects
  for delete to authenticated using (bucket_id = 'gifts' and public.is_admin());

-- =====================================================================
--  LAST STEP (run separately, after creating your admin user in
--  Authentication → Users → Add user). Put YOUR email:
--
--  insert into public.admins (user_id)
--  select id from auth.users where email = 'you@example.com';
-- =====================================================================
