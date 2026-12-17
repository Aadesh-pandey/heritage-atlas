-- HERITAGE ATLAS Phase 6: run this whole file once in Supabase > SQL Editor.
-- Remembers which districts each user opened recently.
create table if not exists recent_views (
  user_id uuid not null references auth.users(id) on delete cascade,
  district_id bigint not null references districts(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (user_id, district_id)
);
alter table recent_views enable row level security;
create policy "own recent views" on recent_views for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
