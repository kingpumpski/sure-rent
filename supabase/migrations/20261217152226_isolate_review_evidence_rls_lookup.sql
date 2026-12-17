create or replace function private.has_current_review_evidence(p_property_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.property_private_details d
     where d.property_id = p_property_id
       and d.reviewed_by = (select auth.uid())
       and d.reviewed_at is not null
       and char_length(btrim(coalesce(d.review_note, ''))) between 10 and 1000
  );
$$;

revoke all on function private.has_current_review_evidence(uuid) from public, anon, authenticated;
grant execute on function private.has_current_review_evidence(uuid) to authenticated;

drop policy if exists properties_update_owner_or_officer on public.properties;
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
      and (select private.has_current_review_evidence(properties.id))
      and (
        (select private.has_platform_role('officer'::public.app_role))
        or (select private.has_platform_role('platform_admin'::public.app_role))
      )
    )
  );
