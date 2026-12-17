grant insert (status) on public.property_units to authenticated;

drop policy if exists property_units_owner_insert on public.property_units;
create policy property_units_owner_insert
  on public.property_units for insert to authenticated
  with check (
    status = 'vacant'::public.unit_status
    and exists (
      select 1 from public.properties p
      where p.id = property_units.property_id
        and p.owner_id = (select auth.uid())
        and p.status in ('draft'::public.property_status, 'submitted'::public.property_status)
    )
  );
