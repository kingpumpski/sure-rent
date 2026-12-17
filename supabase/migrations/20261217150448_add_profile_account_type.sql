-- Persist a self-declared account category without turning user-editable metadata into authorization.
create type public.profile_account_type as enum ('tenant', 'owner');

alter table public.profiles
  add column account_type public.profile_account_type not null default 'tenant';

create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_account_type public.profile_account_type;
begin
  requested_account_type :=
    case
      when new.raw_user_meta_data ->> 'account_type' = 'owner'
        then 'owner'::public.profile_account_type
      else 'tenant'::public.profile_account_type
    end;

  insert into public.profiles (id, full_name, phone, account_type)
  values (
    new.id,
    left(nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''), 160),
    left(nullif(btrim(coalesce(new.raw_user_meta_data ->> 'phone', '')), ''), 32),
    requested_account_type
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_auth_user() from public, anon, authenticated;
