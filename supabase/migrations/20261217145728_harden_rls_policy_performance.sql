-- Consolidate RLS read policies and add indexes for foreign-key access paths.

drop policy if exists properties_public_approved_read on public.properties;
drop policy if exists properties_owner_read on public.properties;
drop policy if exists properties_officer_read on public.properties;

create policy properties_public_read_approved
  on public.properties for select to anon
  using (status = 'approved');

create policy properties_authenticated_read_scoped
  on public.properties for select to authenticated
  using (
    status = 'approved'
    or owner_id = (select auth.uid())
    or (select private.has_platform_role('officer'::public.app_role))
    or (select private.has_platform_role('platform_admin'::public.app_role))
  );

drop policy if exists property_units_public_vacant_read on public.property_units;
drop policy if exists property_units_owner_read on public.property_units;
drop policy if exists property_units_officer_read on public.property_units;

create policy property_units_public_read_vacant
  on public.property_units for select to anon
  using (
    status = 'vacant'
    and exists (
      select 1 from public.properties p
      where p.id = property_units.property_id and p.status = 'approved'
    )
  );

create policy property_units_authenticated_read_scoped
  on public.property_units for select to authenticated
  using (
    (
      status = 'vacant'
      and exists (
        select 1 from public.properties p
        where p.id = property_units.property_id and p.status = 'approved'
      )
    )
    or exists (
      select 1 from public.properties p
      where p.id = property_units.property_id and p.owner_id = (select auth.uid())
    )
    or (select private.has_platform_role('officer'::public.app_role))
    or (select private.has_platform_role('platform_admin'::public.app_role))
  );

drop policy if exists viewing_requests_requester_read on public.viewing_requests;
drop policy if exists viewing_requests_property_owner_read on public.viewing_requests;

create policy viewing_requests_participant_read
  on public.viewing_requests for select to authenticated
  using (
    requester_id = (select auth.uid())
    or exists (
      select 1 from public.properties p
      where p.id = viewing_requests.property_id and p.owner_id = (select auth.uid())
    )
  );

create index if not exists properties_reviewed_by_idx
  on public.properties (reviewed_by)
  where reviewed_by is not null;
create index if not exists property_favorites_property_id_idx
  on public.property_favorites (property_id);
create index if not exists role_grants_granted_by_idx
  on public.role_grants (granted_by)
  where granted_by is not null;
create index if not exists viewing_requests_unit_id_idx
  on public.viewing_requests (unit_id)
  where unit_id is not null;

create policy audit_events_service_role_all
  on private.audit_events for all to service_role
  using (true) with check (true);
create policy outbox_events_service_role_all
  on private.outbox_events for all to service_role
  using (true) with check (true);
