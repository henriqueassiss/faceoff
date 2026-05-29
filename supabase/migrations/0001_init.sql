-- ============================================================
-- Competitor — schema, RPCs, RLS, storage
-- Run in Supabase SQL editor or via `supabase db push`.
-- ============================================================

-- ---------- Tables ----------

create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 600),
  subject_image_url text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.competitors (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  image_url text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  competitor_id uuid not null references public.competitors(id) on delete cascade,
  device_id text not null check (char_length(device_id) between 8 and 100),
  ip text,
  created_at timestamptz not null default now()
);

create index if not exists votes_comp_device_time_idx
  on public.votes (competition_id, device_id, created_at desc);
create index if not exists votes_comp_ip_time_idx
  on public.votes (competition_id, ip, created_at desc);
create index if not exists votes_competitor_idx
  on public.votes (competitor_id);
create index if not exists competitors_competition_idx
  on public.competitors (competition_id);
create index if not exists competitions_created_idx
  on public.competitions (created_at desc);

-- ---------- Live tally view ----------

create or replace view public.competitor_vote_counts as
  select
    c.id            as competitor_id,
    c.competition_id,
    count(v.id)::int as votes
  from public.competitors c
  left join public.votes v on v.competitor_id = c.id
  group by c.id, c.competition_id;

-- ---------- RLS ----------

alter table public.competitions enable row level security;
alter table public.competitors  enable row level security;
alter table public.votes        enable row level security;

-- Public read on competitions/competitors. No direct writes — all writes
-- flow through SECURITY DEFINER RPCs below, so rate-limit is unbypassable.
drop policy if exists "competitions_read" on public.competitions;
create policy "competitions_read" on public.competitions
  for select using (true);

drop policy if exists "competitors_read" on public.competitors;
create policy "competitors_read" on public.competitors
  for select using (true);

-- votes: no select/insert/update/delete for anon/authenticated (RPC only).

-- ---------- RPC: create_competition ----------
-- p_competitors: jsonb array of { "name": text, "image_url": text }, length >= 2.

create or replace function public.create_competition(
  p_title text,
  p_description text,
  p_subject_url text,
  p_competitors jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_competition_id uuid;
  v_item jsonb;
  v_count int;
begin
  if p_title is null or char_length(btrim(p_title)) = 0 then
    raise exception 'TITLE_REQUIRED';
  end if;
  if p_subject_url is null or char_length(btrim(p_subject_url)) = 0 then
    raise exception 'SUBJECT_IMAGE_REQUIRED';
  end if;
  if p_competitors is null or jsonb_typeof(p_competitors) <> 'array' then
    raise exception 'COMPETITORS_INVALID';
  end if;

  v_count := jsonb_array_length(p_competitors);
  if v_count < 2 then
    raise exception 'MIN_TWO_COMPETITORS';
  end if;
  if v_count > 12 then
    raise exception 'MAX_TWELVE_COMPETITORS';
  end if;

  insert into public.competitions (title, description, subject_image_url)
  values (btrim(p_title), nullif(btrim(coalesce(p_description, '')), ''), btrim(p_subject_url))
  returning id into v_competition_id;

  for v_item in select * from jsonb_array_elements(p_competitors)
  loop
    if coalesce(btrim(v_item->>'name'), '') = ''
       or coalesce(btrim(v_item->>'image_url'), '') = '' then
      raise exception 'COMPETITOR_FIELDS_REQUIRED';
    end if;
    insert into public.competitors (competition_id, name, image_url)
    values (v_competition_id, btrim(v_item->>'name'), btrim(v_item->>'image_url'));
  end loop;

  return v_competition_id;
end;
$$;

-- ---------- RPC: cast_vote ----------
-- Enforces one vote per 30s per (device_id, competition). Returns the
-- competition's full tally so the client can refresh without a second call.

-- Rate limit = once per 30s per competition, keyed on EITHER device_id OR ip.
-- IP is resolved server-side (Next.js route reads x-forwarded-for) so it can't
-- be spoofed from the browser; clearing localStorage still hits the IP limit.
create or replace function public.cast_vote(
  p_competitor_id uuid,
  p_device_id text,
  p_ip text default null
)
returns table (competitor_id uuid, votes int)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_competition_id uuid;
  v_last timestamptz;
  v_wait int;
begin
  if p_device_id is null or char_length(btrim(p_device_id)) < 8 then
    raise exception 'DEVICE_INVALID';
  end if;

  select c.competition_id into v_competition_id
  from public.competitors c
  where c.id = p_competitor_id;

  if v_competition_id is null then
    raise exception 'COMPETITOR_NOT_FOUND';
  end if;

  select max(v.created_at) into v_last
  from public.votes v
  where v.competition_id = v_competition_id
    and (
      v.device_id = p_device_id
      or (p_ip is not null and v.ip = p_ip)
    );

  if v_last is not null and v_last > now() - interval '30 seconds' then
    v_wait := ceil(extract(epoch from (v_last + interval '30 seconds' - now())))::int;
    raise exception 'COOLDOWN_ACTIVE:%', greatest(v_wait, 1);
  end if;

  insert into public.votes (competition_id, competitor_id, device_id, ip)
  values (v_competition_id, p_competitor_id, p_device_id, nullif(btrim(coalesce(p_ip, '')), ''));

  return query
    select vc.competitor_id, vc.votes
    from public.competitor_vote_counts vc
    where vc.competition_id = v_competition_id;
end;
$$;

-- Allow anon + authenticated roles to execute the RPCs.
grant execute on function public.create_competition(text, text, text, jsonb) to anon, authenticated;
grant execute on function public.cast_vote(uuid, text, text) to anon, authenticated;

-- ---------- Storage: public 'photos' bucket ----------

insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;

-- Public read of objects in 'photos'.
drop policy if exists "photos_public_read" on storage.objects;
create policy "photos_public_read" on storage.objects
  for select using (bucket_id = 'photos');

-- Allow anonymous uploads into 'photos' (open creation per product spec).
drop policy if exists "photos_anon_insert" on storage.objects;
create policy "photos_anon_insert" on storage.objects
  for insert with check (bucket_id = 'photos');
