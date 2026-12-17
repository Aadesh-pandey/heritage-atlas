-- HERITAGE ATLAS Phase 5: run this whole file once in Supabase > SQL Editor.

-- 1. Admins can change another user's role (users still can never change their own).
create or replace function set_user_role(target uuid, new_role app_role) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  if target = auth.uid() and new_role <> 'admin' then raise exception 'You cannot remove your own admin role'; end if;
  update profiles set role = new_role where id = target;
end $$;
revoke all on function set_user_role(uuid, app_role) from public;
grant execute on function set_user_role(uuid, app_role) to authenticated;

-- 2. Admins can list users with their email (auth.users is not readable from the browser).
create or replace function admin_list_users()
returns table (id uuid, email text, display_name text, role app_role, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, u.email::text, p.display_name, p.role, p.created_at
  from profiles p join auth.users u on u.id = p.id
  where is_admin()
  order by p.created_at desc
$$;
revoke all on function admin_list_users() from public;
grant execute on function admin_list_users() to authenticated;

-- 3. Storage bucket for images (public read, admin-only write).
insert into storage.buckets (id, name, public) values ('heritage-images', 'heritage-images', true)
on conflict (id) do nothing;
create policy "public read heritage images" on storage.objects for select using (bucket_id = 'heritage-images');
create policy "admin upload heritage images" on storage.objects for insert with check (bucket_id = 'heritage-images' and is_admin());
create policy "admin update heritage images" on storage.objects for update using (bucket_id = 'heritage-images' and is_admin());
create policy "admin delete heritage images" on storage.objects for delete using (bucket_id = 'heritage-images' and is_admin());

-- 4. Make YOURSELF the first admin (change the email, then run this line):
-- update profiles set role = 'admin' where id = (select id from auth.users where email = 'your-email@example.com');
