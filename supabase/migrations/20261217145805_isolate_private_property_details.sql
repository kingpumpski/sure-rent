-- Keep exact digital addresses and non-public review metadata out of the broadly readable listing table.

alter table public.properties
  drop column digital_address,
  drop column review_note,
  drop column reviewed_by,
  drop column reviewed_at;

revoke select on public.properties from authenticated;
grant select (
  id,
  owner_id,
  title,
  description,
  property_type,
  purpose,
  region,
  town,
  suburb,
  landmarks,
  price,
  currency,
  bedrooms,
  bathrooms,
  floor_area_sqm,
  status,
  created_at,
  updated_at
) on public.properties to authenticated;

create table public.property_private_details (
  property_id uuid primary key references public.properties(id) on delete cascade,
  digital_address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint property_private_details_address_length
    check (digital_address is null or char_length(digital_address) <= 32)
);

alter table public.property_private_details enable row level security;

create policy property_private_details_participant_read
  on public.property_private_details for select to authenticated
  using (
    exists (
      select 1 from public.properties p
      where p.id = property_private_details.property_id
        and p.owner_id = (select auth.uid())
    )
    or (select private.has_platform_role('officer'::public.app_role))
    or (select private.has_platform_role('platform_admin'::public.app_role))
  );

create policy property_private_details_owner_insert_draft
  on public.property_private_details for insert to authenticated
  with check (
    exists (
      select 1 from public.properties p
      where p.id = property_private_details.property_id
        and p.owner_id = (select auth.uid())
        and p.status = 'draft'
    )
  );

create policy property_private_details_owner_update_draft
  on public.property_private_details for update to authenticated
  using (
    exists (
      select 1 from public.properties p
      where p.id = property_private_details.property_id
        and p.owner_id = (select auth.uid())
        and p.status = 'draft'
    )
  )
  with check (
    exists (
      select 1 from public.properties p
      where p.id = property_private_details.property_id
        and p.owner_id = (select auth.uid())
        and p.status = 'draft'
    )
  );

create trigger property_private_details_set_updated_at
  before update on public.property_private_details
  for each row execute function private.set_updated_at();

grant select on public.property_private_details to authenticated;
grant insert (property_id, digital_address) on public.property_private_details to authenticated;
grant update (digital_address) on public.property_private_details to authenticated;
grant all on public.property_private_details to service_role;
