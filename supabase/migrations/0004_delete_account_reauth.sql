-- Daily Checks: account deletion needs a fresh code from the email inbox.
--
-- The app calls supabase.auth.reauthenticate(), which emails a 6-digit code
-- (Reauthentication template). Supabase Auth stores it on the user as
--   reauthentication_token = hex(sha224(email || code))
--   reauthentication_sent_at = when it was sent
-- (the same check Auth runs for updateUser({ nonce })). delete_account(code)
-- checks it here, so a stolen session alone can't delete the account.
--
-- A wrong code burns the code: the user has to request a new one, so the
-- 6 digits can't be guessed by retrying.

-- The old delete_account() (no code, from 0003) stays for now: app builds
-- already in the App Store and in review still call it. Drop it in a later
-- migration once every shipped build uses delete_account(code).

create or replace function public.delete_account(code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  u auth.users%rowtype;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;

  select * into u from auth.users where id = auth.uid() for update;

  if coalesce(u.reauthentication_token, '') = ''
     or u.reauthentication_sent_at is null
     or u.reauthentication_sent_at < now() - interval '1 hour'  -- Auth's email OTP expiry
     or u.reauthentication_token <> pg_catalog.encode(
          pg_catalog.sha224(pg_catalog.convert_to(u.email || pg_catalog.btrim(code), 'UTF8')), 'hex')
  then
    update auth.users set reauthentication_token = '' where id = u.id;
    return false;
  end if;

  -- Every user_id foreign key is `on delete cascade`.
  delete from auth.users where id = u.id;
  return true;
end;
$$;

revoke execute on function public.delete_account(text) from public, anon;
grant execute on function public.delete_account(text) to authenticated;
