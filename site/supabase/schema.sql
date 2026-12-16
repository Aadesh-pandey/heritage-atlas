-- HERITAGE ATLAS: run this whole file in Supabase > SQL Editor.
create type content_class as enum ('verified_fact', 'interpretation', 'legend');
create type app_role as enum ('user', 'admin');
create type era_t as enum ('ancient', 'medieval', 'modern');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role app_role not null default 'user',
  language text not null default 'en',
  created_at timestamptz not null default now()
);

create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin')
$$;

-- Geography. admin_levels lets each country name its own hierarchy.
create table countries (
  id bigint generated always as identity primary key,
  iso2 char(2) unique not null,
  name text not null,
  flag_emoji text,
  admin_levels jsonb
);
create table states (
  id bigint generated always as identity primary key,
  country_id bigint not null references countries(id) on delete cascade,
  name text not null, slug text not null,
  unique (country_id, slug)
);
create table regions (
  id bigint generated always as identity primary key,
  state_id bigint not null references states(id) on delete cascade,
  name text not null, slug text not null,
  unique (state_id, slug)
);
create table districts (
  id bigint generated always as identity primary key,
  state_id bigint not null references states(id) on delete cascade,
  region_id bigint references regions(id) on delete set null, -- optional: not every country has regions
  name text not null, slug text not null,
  area_km2 numeric, population bigint, census_year int,
  headquarters text, overview text,
  lat double precision, lng double precision,
  published boolean not null default false,
  unique (state_id, slug)
);

-- Content. NULL or missing = show "Information currently unavailable".
create table historical_events (
  id bigint generated always as identity primary key,
  district_id bigint not null references districts(id) on delete cascade,
  era era_t not null,
  year_start int, year_end int, period_label text,
  title text not null, description text,
  class content_class not null default 'verified_fact',
  published boolean not null default false
);
create table personalities (
  id bigint generated always as identity primary key,
  district_id bigint not null references districts(id) on delete cascade,
  name text not null, category text, birth_year int, death_year int, summary text,
  class content_class not null default 'verified_fact',
  published boolean not null default false
);
create table monuments (
  id bigint generated always as identity primary key,
  district_id bigint not null references districts(id) on delete cascade,
  name text not null,
  kind text check (kind in ('fort','temple','mosque','church','museum','archaeological_site','building','other')),
  built_period text, description text,
  lat double precision, lng double precision,
  class content_class not null default 'verified_fact',
  published boolean not null default false
);
create table cultural_info (
  id bigint generated always as identity primary key,
  district_id bigint not null references districts(id) on delete cascade,
  topic text not null check (topic in ('language','clothing','festival','custom','art','cuisine')),
  title text not null, description text,
  class content_class not null default 'verified_fact',
  published boolean not null default false
);
create table tourism_places (
  id bigint generated always as identity primary key,
  district_id bigint not null references districts(id) on delete cascade,
  name text not null, description text, best_time text, travel_info text,
  lat double precision, lng double precision,
  published boolean not null default false
);
-- Polymorphic: attach to any entity via (entity_type, entity_id).
create table images (
  id bigint generated always as identity primary key,
  entity_type text not null, entity_id bigint not null,
  url text not null, caption text, credit text, license text,
  published boolean not null default false
);
create table source_references (
  id bigint generated always as identity primary key,
  entity_type text not null, entity_id bigint not null,
  title text not null, publisher text, url text, accessed_on date,
  published boolean not null default false
);

-- User data
create table favourites (
  user_id uuid not null references auth.users(id) on delete cascade,
  district_id bigint not null references districts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, district_id)
);
create table bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id bigint not null references historical_events(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);
create table corrections (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  entity_type text not null, entity_id bigint not null,
  message text not null,
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  created_at timestamptz not null default now()
);

-- Row Level Security
alter table profiles enable row level security;
create policy "own profile" on profiles for select using (id = auth.uid() or is_admin());
create policy "update own profile" on profiles for update using (id = auth.uid());
revoke update on profiles from authenticated;
grant update (display_name, language) on profiles to authenticated; -- users can never change their own role

do $$ declare t text; begin
  foreach t in array array['countries','states','regions'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "public read" on %I for select using (true)', t);
    execute format('create policy "admin write" on %I for all using (is_admin()) with check (is_admin())', t);
  end loop;
  foreach t in array array['districts','historical_events','personalities','monuments','cultural_info','tourism_places','images','source_references'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "public read published" on %I for select using (published or is_admin())', t);
    execute format('create policy "admin write" on %I for all using (is_admin()) with check (is_admin())', t);
  end loop;
  foreach t in array array['favourites','bookmarks'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "own rows" on %I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

alter table corrections enable row level security;
create policy "submit correction" on corrections for insert with check (user_id = auth.uid());
create policy "read own or admin" on corrections for select using (user_id = auth.uid() or is_admin());
create policy "admin review" on corrections for update using (is_admin());

-- Starter rows (only country names and ISO codes; no history content)
insert into countries (iso2, name, flag_emoji, admin_levels) values
  ('IN', 'India', '🇮🇳', '{"l1":"State","l2":"Division","l3":"District"}'),
  ('GB', 'United Kingdom', '🇬🇧', '{"l1":"Nation","l2":"County","l3":"District"}'),
  ('US', 'United States', '🇺🇸', '{"l1":"State","l2":"Region","l3":"County"}')
on conflict (iso2) do nothing;
