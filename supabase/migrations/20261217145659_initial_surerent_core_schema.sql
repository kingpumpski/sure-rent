-- SureRent core schema foundation.
-- Apply to development/staging first. This migration intentionally contains no seed or production data.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated, service_role;

create type public.app_role as enum (
  'owner',
  'tenant',
  'officer',
  'finance',
  'platform_admin'
);

create type public.property_purpose as enum ('rent', 'sale', 'lease');
create type public.property_status as enum (
  'draft',
  'submitted',
  'approved',
  'rejected',
  'suspended',
  'withdrawn'
);
create type public.unit_status as enum ('vacant', 'reserved', 'occupied');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_full_name_length check (full_name is null or char_length(full_name) <= 160),
  constraint profiles_phone_length check (phone is null or char_length(phone) <= 32)
);

create table public.role_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  scope_type text not null default 'platform'
    check (scope_type in ('platform', 'region', 'property')),
  scope_id uuid,
  granted_by uuid references auth.users(id) on delete set null,
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  constraint role_grants_scope_shape check (
    (scope_type = 'platform' and scope_id is null)
    or (scope_type in ('region', 'property') and scope_id is not null)
  ),
  constraint role_grants_expiry check (expires_at is null or expires_at > granted_at)
);

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  title text not null,
  description text not null default '',
  property_type text not null,
  purpose public.property_purpose not null,
  region text not null,
  town text not null,
  suburb text,
  landmarks text,
  digital_address text,
  price numeric(14,2) not null check (price > 0),
  currency char(3) not null default 'GHS' check (currency = 'GHS'),
  bedrooms smallint not null default 0 check (bedrooms >= 0),
  bathrooms numeric(4,1) not null default 0 check (bathrooms >= 0),
  floor_area_sqm numeric(10,2) check (floor_area_sqm is null or floor_area_sqm > 0),
  status public.property_status not null default 'draft',
  review_note text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint properties_title_length check (char_length(title) between 5 and 180),
  constraint properties_description_length check (char_length(description) <= 12000),
  constraint properties_type_length check (char_length(property_type) between 2 and 80),
  constraint properties_region_length check (char_length(region) between 2 and 80),
  constraint properties_town_length check (char_length(town) between 2 and 120)
);

create table public.property_units (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete restrict,
  label text not null,
  unit_type text not null default 'home'
    check (unit_type in ('home', 'unit', 'room', 'bed')),
  price numeric(14,2) not null check (price > 0),
  currency char(3) not null default 'GHS' check (currency = 'GHS'),
  status public.unit_status not null default 'vacant',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint property_units_label_length check (char_length(label) between 1 and 120),
  unique (property_id, label)
);

create table public.viewing_requests (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete restrict,
  unit_id uuid references public.property_units(id) on delete restrict,
  requester_id uuid not null references auth.users(id) on delete restrict,
  preferred_at timestamptz not null,
  message text not null default '',
  status text not null default 'requested'
    check (status in ('requested', 'confirmed', 'declined', 'cancelled', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint viewing_message_length check (char_length(message) <= 2000)
);

create table public.property_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, property_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  message text not null,
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notifications_title_length check (char_length(title) between 1 and 180),
  constraint notifications_message_length check (char_length(message) between 1 and 4000)
);

create table private.audit_events (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_id uuid,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  request_id uuid,
  outcome text not null default 'success' check (outcome in ('success', 'denied', 'failed')),
  metadata jsonb not null default '{}'::jsonb
);

create table private.outbox_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  aggregate_type text not null,
  aggregate_id uuid not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'delivered', 'failed')),
  attempts integer not null default 0 check (attempts >= 0),
  next_attempt_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

create index role_grants_user_role_active_idx
  on public.role_grants (user_id, role, expires_at)
  where revoked_at is null;
create index properties_owner_created_idx
  on public.properties (owner_id, created_at desc);
create index properties_public_search_idx
  on public.properties (region, town, purpose, created_at desc)
  where status = 'approved';
create index property_units_property_status_idx
  on public.property_units (property_id, status);
create index viewing_requests_requester_created_idx
  on public.viewing_requests (requester_id, created_at desc);
create index viewing_requests_property_created_idx
  on public.viewing_requests (property_id, created_at desc);
create index notifications_recipient_unread_idx
  on public.notifications (recipient_id, created_at desc)
  where read_at is null;
create index outbox_events_pending_idx
  on private.outbox_events (next_attempt_at, created_at)
  where status in ('pending', 'failed');

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function private.has_platform_role(p_role public.app_role)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1
    from public.role_grants rg
    where rg.user_id = (select auth.uid())
      and rg.role = p_role
      and rg.scope_type = 'platform'
      and rg.scope_id is null
      and rg.revoked_at is null
      and (rg.expires_at is null or rg.expires_at > now())
  );
$$;

revoke all on function private.set_updated_at() from public, anon, authenticated;
revoke all on function private.handle_new_auth_user() from public, anon, authenticated;
revoke all on function private.has_platform_role(public.app_role) from public, anon;
grant execute on function private.has_platform_role(public.app_role) to authenticated;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger properties_set_updated_at
  before update on public.properties
  for each row execute function private.set_updated_at();
create trigger property_units_set_updated_at
  before update on public.property_units
  for each row execute function private.set_updated_at();
create trigger viewing_requests_set_updated_at
  before update on public.viewing_requests
  for each row execute function private.set_updated_at();

alter table public.profiles enable row level security;
alter table public.role_grants enable row level security;
alter table public.properties enable row level security;
alter table public.property_units enable row level security;
alter table public.viewing_requests enable row level security;
alter table public.property_favorites enable row level security;
alter table public.notifications enable row level security;
alter table private.audit_events enable row level security;
alter table private.outbox_events enable row level security;

create policy profiles_select_self
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy profiles_update_self
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy role_grants_select_self
  on public.role_grants for select to authenticated
  using ((select auth.uid()) = user_id);

create policy properties_public_approved_read
  on public.properties for select to anon, authenticated
  using (status = 'approved');
create policy properties_owner_read
  on public.properties for select to authenticated
  using (owner_id = (select auth.uid()));
create policy properties_officer_read
  on public.properties for select to authenticated
  using (
    (select private.has_platform_role('officer'::public.app_role))
    or (select private.has_platform_role('platform_admin'::public.app_role))
  );
create policy properties_owner_insert_draft
  on public.properties for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'draft');
create policy properties_owner_update_draft
  on public.properties for update to authenticated
  using (owner_id = (select auth.uid()) and status = 'draft')
  with check (owner_id = (select auth.uid()) and status = 'draft');

create policy property_units_public_vacant_read
  on public.property_units for select to anon, authenticated
  using (
    status = 'vacant'
    and exists (
      select 1 from public.properties p
      where p.id = property_units.property_id and p.status = 'approved'
    )
  );
create policy property_units_owner_read
  on public.property_units for select to authenticated
  using (
    exists (
      select 1 from public.properties p
      where p.id = property_units.property_id and p.owner_id = (select auth.uid())
    )
  );
create policy property_units_officer_read
  on public.property_units for select to authenticated
  using (
    (select private.has_platform_role('officer'::public.app_role))
    or (select private.has_platform_role('platform_admin'::public.app_role))
  );
create policy property_units_owner_insert
  on public.property_units for insert to authenticated
  with check (
    exists (
      select 1 from public.properties p
      where p.id = property_units.property_id
        and p.owner_id = (select auth.uid())
        and p.status = 'draft'
    )
  );
create policy property_units_owner_update
  on public.property_units for update to authenticated
  using (
    exists (
      select 1 from public.properties p
      where p.id = property_units.property_id
        and p.owner_id = (select auth.uid())
        and p.status = 'draft'
    )
  )
  with check (
    exists (
      select 1 from public.properties p
      where p.id = property_units.property_id
        and p.owner_id = (select auth.uid())
        and p.status = 'draft'
    )
  );

create policy viewing_requests_requester_read
  on public.viewing_requests for select to authenticated
  using (requester_id = (select auth.uid()));
create policy viewing_requests_property_owner_read
  on public.viewing_requests for select to authenticated
  using (
    exists (
      select 1 from public.properties p
      where p.id = viewing_requests.property_id and p.owner_id = (select auth.uid())
    )
  );
create policy viewing_requests_requester_insert
  on public.viewing_requests for insert to authenticated
  with check (
    requester_id = (select auth.uid())
    and exists (
      select 1 from public.properties p
      where p.id = viewing_requests.property_id and p.status = 'approved'
    )
    and (
      unit_id is null
      or exists (
        select 1 from public.property_units u
        where u.id = viewing_requests.unit_id
          and u.property_id = viewing_requests.property_id
          and u.status = 'vacant'
      )
    )
    and status = 'requested'
  );

create policy property_favorites_read_self
  on public.property_favorites for select to authenticated
  using (user_id = (select auth.uid()));
create policy property_favorites_insert_self
  on public.property_favorites for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.properties p
      where p.id = property_id and p.status = 'approved'
    )
  );
create policy property_favorites_delete_self
  on public.property_favorites for delete to authenticated
  using (user_id = (select auth.uid()));

create policy notifications_read_recipient
  on public.notifications for select to authenticated
  using (recipient_id = (select auth.uid()));
create policy notifications_mark_read_recipient
  on public.notifications for update to authenticated
  using (recipient_id = (select auth.uid()))
  with check (recipient_id = (select auth.uid()));

grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

grant select on public.role_grants to authenticated;

grant select on public.properties to authenticated;
grant insert (owner_id, title, description, property_type, purpose, region, town, suburb, landmarks, digital_address, price, currency, bedrooms, bathrooms, floor_area_sqm)
  on public.properties to authenticated;
grant update (title, description, property_type, purpose, region, town, suburb, landmarks, digital_address, price, currency, bedrooms, bathrooms, floor_area_sqm)
  on public.properties to authenticated;

grant select on public.property_units to authenticated;
grant insert (property_id, label, unit_type, price, currency) on public.property_units to authenticated;
grant update (label, unit_type, price, currency) on public.property_units to authenticated;

grant select, insert on public.viewing_requests to authenticated;
grant select, insert, delete on public.property_favorites to authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Anonymous users receive only curated listing columns, never owner IDs or exact digital addresses.
grant select (id, title, description, property_type, purpose, region, town, suburb, landmarks, price, currency, bedrooms, bathrooms, floor_area_sqm, status, created_at)
  on public.properties to anon;
grant select (id, property_id, label, unit_type, price, currency, status)
  on public.property_units to anon;

create view public.public_property_listings
with (security_invoker = true)
as
select
  p.id as property_id,
  p.title,
  p.description,
  p.property_type,
  p.purpose,
  p.region,
  p.town,
  p.suburb,
  p.landmarks,
  p.price as asking_price,
  p.currency,
  p.bedrooms,
  p.bathrooms,
  p.floor_area_sqm,
  p.created_at,
  u.id as unit_id,
  u.label as unit_label,
  u.unit_type,
  u.price as unit_price,
  u.currency as unit_currency
from public.properties p
join public.property_units u on u.property_id = p.id
where p.status = 'approved'
  and u.status = 'vacant';

grant select on public.public_property_listings to anon, authenticated;

revoke all on private.audit_events, private.outbox_events from public, anon, authenticated;
grant all on private.audit_events, private.outbox_events to service_role;
grant usage, select on sequence private.audit_events_id_seq to service_role;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
