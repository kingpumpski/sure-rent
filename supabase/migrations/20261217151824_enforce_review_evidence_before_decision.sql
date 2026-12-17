drop policy if exists property_private_details_update_owner_or_officer on public.property_private_details;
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
    (
      exists (
        select 1 from public.properties p
        where p.id = property_private_details.property_id
          and p.owner_id = (select auth.uid())
          and p.status = 'draft'::public.property_status
      )
    )
    or (
      exists (
        select 1 from public.properties p
        where p.id = property_private_details.property_id
          and p.status = 'submitted'::public.property_status
      )
      and reviewed_by = (select auth.uid())
      and reviewed_at is not null
      and char_length(btrim(coalesce(review_note, ''))) between 10 and 1000
      and (
        (select private.has_platform_role('officer'::public.app_role))
        or (select private.has_platform_role('platform_admin'::public.app_role))
      )
    )
  );
