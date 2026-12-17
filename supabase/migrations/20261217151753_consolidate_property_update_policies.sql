drop policy if exists properties_owner_update_draft on public.properties;
drop policy if exists properties_officer_review_update on public.properties;
create policy properties_update_owner_or_officer
  on public.properties for update to authenticated
  using (
    (owner_id = (select auth.uid()) and status = 'draft'::public.property_status)
    or (
      status = 'submitted'::public.property_status
      and (
        (select private.has_platform_role('officer'::public.app_role))
        or (select private.has_platform_role('platform_admin'::public.app_role))
      )
    )
  )
  with check (
    (owner_id = (select auth.uid()) and status = 'draft'::public.property_status)
    or (
      status in ('approved'::public.property_status, 'rejected'::public.property_status)
      and (
        (select private.has_platform_role('officer'::public.app_role))
        or (select private.has_platform_role('platform_admin'::public.app_role))
      )
    )
  );

drop policy if exists property_private_details_owner_update_draft on public.property_private_details;
drop policy if exists property_private_details_officer_review_update on public.property_private_details;
create policy property_private_details_update_owner_or_officer
  on public.property_private_details for update to authenticated
  using (
    exists (
      select 1 from public.properties p
      where p.id = property_private_details.property_id
        and p.owner_id = (select auth.uid())
        and p.status = 'draft'::public.property_status
    )
    or (
      exists (
        select 1 from public.properties p
        where p.id = property_private_details.property_id
          and p.status = 'submitted'::public.property_status
      )
      and (
        (select private.has_platform_role('officer'::public.app_role))
        or (select private.has_platform_role('platform_admin'::public.app_role))
      )
    )
  )
  with check (
    exists (
      select 1 from public.properties p
      where p.id = property_private_details.property_id
        and p.owner_id = (select auth.uid())
        and p.status = 'draft'::public.property_status
    )
    or (
      exists (
        select 1 from public.properties p
        where p.id = property_private_details.property_id
          and p.status = 'submitted'::public.property_status
      )
      and (
        (select private.has_platform_role('officer'::public.app_role))
        or (select private.has_platform_role('platform_admin'::public.app_role))
      )
    )
  );
