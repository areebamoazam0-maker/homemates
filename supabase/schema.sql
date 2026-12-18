-- Homemates MVP database. Paste this whole file into Supabase: SQL Editor > New query > Run.
-- Safe to run once on a new, empty project.

-- 1. Tables ---------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 40),
  role text not null check (role in ('tenant','landlord')),
  created_at timestamptz not null default now()
);

-- Lifestyle answers. Private: only the owner can read them.
create table public.lifestyle (
  user_id uuid primary key references auth.users(id) on delete cascade,
  age int not null check (age between 18 and 35),
  tidiness int not null check (tidiness between 1 and 5),
  rhythm text not null check (rhythm in ('early','between','night')),
  guests int not null check (guests between 1 and 5),
  smoker boolean not null default false,
  budget int not null check (budget between 200 and 3000),
  city text not null,
  move_in date,
  consent_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  landlord_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 80),
  city text not null,
  district text not null,
  rent int not null check (rent between 100 and 3000),
  charges int not null default 0 check (charges between 0 and 1000),
  rooms_free int not null default 1 check (rooms_free between 1 and 10),
  size_m2 int check (size_m2 between 5 and 400),
  furnished boolean not null default true,
  available_from date,
  description text check (char_length(description) <= 1500),
  photo_url text check (photo_url is null or photo_url like 'https://%'),
  status text not null default 'open' check (status in ('open','filled')),
  demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- People already living in the flat. Only the landlord reads raw rows;
-- tenants only ever get a score and a short summary through listing_scores().
create table public.flatmates (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 40),
  age int check (age between 18 and 99),
  occupation text check (char_length(occupation) <= 60),
  tidiness int not null check (tidiness between 1 and 5),
  rhythm text not null check (rhythm in ('early','between','night')),
  guests int not null check (guests between 1 and 5),
  smoker boolean not null default false,
  consent boolean not null check (consent = true)
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  tenant_id uuid not null references auth.users(id) on delete cascade,
  message text check (char_length(message) <= 1000),
  move_in date,
  score int,
  status text not null default 'sent' check (status in ('sent','accepted','declined')),
  created_at timestamptz not null default now(),
  unique (listing_id, tenant_id)
);

-- 2. Compatibility score ----------------------------------------------------
-- Per flatmate: tidiness 40%, daily rhythm 35%, guests 25%; smoker mismatch x0.8.
-- Per listing: 0.6 x average + 0.4 x weakest flatmate. Never uses age, gender or origin.

create or replace function public.pair_score(
  t_tid int, t_rhy text, t_gue int, t_smk boolean,
  f_tid int, f_rhy text, f_gue int, f_smk boolean)
returns numeric language sql immutable as $$
  select (
    0.40 * (1 - abs(t_tid - f_tid) / 4.0)
  + 0.35 * (case when t_rhy = f_rhy then 1
                 when t_rhy = 'between' or f_rhy = 'between' then 0.5
                 else 0 end)
  + 0.25 * (1 - abs(t_gue - f_gue) / 4.0)
  ) * (case when t_smk = f_smk then 1 else 0.8 end)
$$;

create or replace function public.score_for(p_listing uuid, p_tenant uuid)
returns int language sql stable security definer set search_path = public as $$
  select case when count(f.id) = 0 then null else
    round(100 * (0.6 * avg(s.v) + 0.4 * min(s.v)))::int end
  from public.flatmates f
  join public.lifestyle l on l.user_id = p_tenant
  cross join lateral (select public.pair_score(l.tidiness, l.rhythm, l.guests, l.smoker,
                                               f.tidiness, f.rhythm, f.guests, f.smoker) as v) s
  where f.listing_id = p_listing
$$;
revoke all on function public.score_for(uuid, uuid) from public, anon, authenticated;

-- Scores for every open listing, for the signed-in tenant.
create or replace function public.my_scores()
returns table (listing_id uuid, score int)
language sql stable security definer set search_path = public as $$
  select l.id, public.score_for(l.id, auth.uid())
  from public.listings l
  where l.status = 'open' and exists (select 1 from public.lifestyle where user_id = auth.uid())
$$;

-- One listing: overall score plus, per flatmate, only what the tenant needs.
create or replace function public.listing_scores(p_listing uuid)
returns table (first_name text, age int, occupation text, tidiness int, rhythm text,
               guests int, smoker boolean, pair int, overall int)
language sql stable security definer set search_path = public as $$
  select f.first_name, f.age, f.occupation, f.tidiness, f.rhythm, f.guests, f.smoker,
         round(100 * public.pair_score(l.tidiness, l.rhythm, l.guests, l.smoker,
                                       f.tidiness, f.rhythm, f.guests, f.smoker))::int,
         public.score_for(p_listing, auth.uid())
  from public.flatmates f
  join public.listings li on li.id = f.listing_id and li.status = 'open'
  join public.lifestyle l on l.user_id = auth.uid()
  where f.listing_id = p_listing
  order by f.first_name
$$;

-- Number of current flatmates per listing (public, no personal data).
create or replace function public.flatmate_counts()
returns table (listing_id uuid, n int)
language sql stable security definer set search_path = public as $$
  select f.listing_id, count(*)::int from public.flatmates f
  join public.listings l on l.id = f.listing_id and l.status = 'open'
  group by f.listing_id
$$;

-- Landlord inbox. Shows first name, score and lifestyle answers. Never age or gender.
create or replace function public.landlord_applications()
returns table (id uuid, listing_id uuid, listing_title text, first_name text, score int,
               tidiness int, rhythm text, guests int, smoker boolean,
               message text, move_in date, status text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select a.id, a.listing_id, li.title, p.first_name, a.score,
         lf.tidiness, lf.rhythm, lf.guests, lf.smoker,
         a.message, a.move_in, a.status, a.created_at
  from public.applications a
  join public.listings li on li.id = a.listing_id and li.landlord_id = auth.uid()
  join public.profiles p on p.id = a.tenant_id
  left join public.lifestyle lf on lf.user_id = a.tenant_id
  order by a.created_at desc
$$;

-- The score saved on an application is computed by the database, not sent by the browser.
create or replace function public.applications_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.tenant_id := auth.uid();
  new.status := 'sent';
  new.created_at := now();
  new.score := public.score_for(new.listing_id, auth.uid());
  return new;
end $$;
create trigger applications_before_insert before insert on public.applications
  for each row execute function public.applications_before_insert();

-- 3. Row-level security -----------------------------------------------------

alter table public.profiles     enable row level security;
alter table public.lifestyle    enable row level security;
alter table public.listings     enable row level security;
alter table public.flatmates    enable row level security;
alter table public.applications enable row level security;

create policy "own profile" on public.profiles
  for all to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "own lifestyle" on public.lifestyle
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "open listings are public" on public.listings
  for select to anon, authenticated using (status = 'open' or landlord_id = auth.uid());
create policy "landlord inserts own" on public.listings
  for insert to authenticated with check (landlord_id = auth.uid());
create policy "landlord updates own" on public.listings
  for update to authenticated using (landlord_id = auth.uid()) with check (landlord_id = auth.uid());
create policy "landlord deletes own" on public.listings
  for delete to authenticated using (landlord_id = auth.uid());

create policy "landlord manages flatmates" on public.flatmates
  for all to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.landlord_id = auth.uid()))
  with check (exists (select 1 from public.listings l where l.id = listing_id and l.landlord_id = auth.uid()));

create policy "tenant reads own applications" on public.applications
  for select to authenticated
  using (tenant_id = auth.uid()
         or exists (select 1 from public.listings l where l.id = listing_id and l.landlord_id = auth.uid()));
create policy "tenant applies to open listing" on public.applications
  for insert to authenticated
  with check (exists (select 1 from public.listings l where l.id = listing_id and l.status = 'open'
                      and l.landlord_id <> auth.uid())
              and exists (select 1 from public.lifestyle where user_id = auth.uid()));
create policy "landlord decides" on public.applications
  for update to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.landlord_id = auth.uid()));

-- 4. Grants (what each role may touch at all; RLS then filters rows) ----------

revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.listings to anon;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.lifestyle to authenticated;
grant select, insert, update, delete on public.listings to authenticated;
grant select, insert, update, delete on public.flatmates to authenticated;
grant select, insert on public.applications to authenticated;
grant update (status) on public.applications to authenticated;

revoke all on function public.my_scores(), public.listing_scores(uuid),
  public.landlord_applications(), public.flatmate_counts() from public, anon;
grant execute on function public.my_scores(), public.listing_scores(uuid),
  public.landlord_applications(), public.flatmate_counts() to authenticated;
grant execute on function public.flatmate_counts() to anon;
grant execute on function public.pair_score(int,text,int,boolean,int,text,int,boolean) to authenticated;
