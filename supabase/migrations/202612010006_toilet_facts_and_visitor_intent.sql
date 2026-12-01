-- Crowdsourced facility facts + visitor intent.
-- Why: the map data has coordinates and tags but no cleanliness, soap, water,
-- tissue or safety signal. Those are exactly the things a Maps pack cannot show
-- and the things a visitor decides on. Collect them one tap at a time, moderated
-- like every other submission on the network.
--
-- Both tables are additive. Nothing here touches existing data.

create table if not exists public.toilet_facility_facts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  facility_key text not null check (char_length(btrim(facility_key)) between 3 and 120),
  city_slug text not null check (city_slug ~ '^[a-z0-9-]{2,60}$'),
  fact text not null check (fact in (
    'clean','dirty','soap','no_soap','water','no_water',
    'tissue','no_tissue','baby_changing','attendant',
    'women_section','safe_night','unsafe_night','open_now','closed'
  )),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  client_hash text null check (client_hash is null or char_length(client_hash) <= 64),
  reviewed_at timestamptz null,
  reviewed_by uuid null references auth.users(id) on delete set null
);

create index if not exists toilet_facility_facts_key_idx
  on public.toilet_facility_facts (facility_key, fact, status);
create index if not exists toilet_facility_facts_pending_idx
  on public.toilet_facility_facts (status, created_at desc);

alter table public.toilet_facility_facts enable row level security;

-- Anyone may contribute a pending fact. Nobody anonymous may read pending rows;
-- approved rows are public because they are shown on the map.
grant insert on table public.toilet_facility_facts to anon, authenticated;
grant select on table public.toilet_facility_facts to anon, authenticated;
grant update on table public.toilet_facility_facts to authenticated;

create policy toilet_facts_public_insert on public.toilet_facility_facts
  for insert to anon, authenticated with check (status = 'pending');

create policy toilet_facts_public_read_approved on public.toilet_facility_facts
  for select to anon, authenticated using (status = 'approved');

create policy toilet_facts_admin_read_all on public.toilet_facility_facts
  for select to authenticated using (public.is_super_admin());

create policy toilet_facts_admin_update on public.toilet_facility_facts
  for update to authenticated using (public.is_super_admin());


create table if not exists public.visitor_intent (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  intent text not null check (intent in (
    'need_now','planning','baby_or_family','safety_women','work_or_commute','just_browsing'
  )),
  language text null check (language is null or char_length(language) <= 12),
  wants_translation boolean not null default false,
  page text not null check (char_length(page) <= 200),
  device text null check (device is null or char_length(device) <= 16),
  session_hash text null check (session_hash is null or char_length(session_hash) <= 64)
);

create index if not exists visitor_intent_created_idx on public.visitor_intent (created_at desc);
create index if not exists visitor_intent_intent_idx on public.visitor_intent (intent, language);

alter table public.visitor_intent enable row level security;

grant insert on table public.visitor_intent to anon, authenticated;
grant select on table public.visitor_intent to authenticated;

create policy visitor_intent_public_insert on public.visitor_intent
  for insert to anon, authenticated with check (true);

create policy visitor_intent_admin_read on public.visitor_intent
  for select to authenticated using (public.is_super_admin());
