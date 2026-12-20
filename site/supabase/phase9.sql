-- HERITAGE ATLAS: lets a signed-in user delete their own account and data.
-- Run this whole file once in Supabase > SQL Editor.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'You must be signed in.'; end if;
  if exists (select 1 from public.profiles where id = uid and role = 'admin') then
    raise exception 'Admin accounts cannot be deleted here. Ask another admin to change your role first.';
  end if;
  delete from public.favourites   where user_id = uid;
  delete from public.bookmarks    where user_id = uid;
  delete from public.recent_views where user_id = uid;
  delete from public.corrections  where user_id = uid;
  delete from auth.users          where id = uid;   -- also removes the profile row
end $$;
revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;
