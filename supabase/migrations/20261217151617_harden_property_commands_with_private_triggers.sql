alter table public.property_private_details
  add column if not exists review_note text,
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add constraint property_private_details_review_note_length
    check (review_note is null or char_length(review_note) <= 1000);

grant update (review_note, reviewed_by, reviewed_at)
  on public.property_private_details to authenticated;

drop policy if exists properties_owner_insert_draft on public.properties;
create policy properties_owner_insert_draft
  on public.properties for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and status in ('draft'::public.property_status, 'submitted'::public.property_status)
  );

drop policy if exists properties_officer_review_update on public.properties;
create policy properties_officer_review_update
  on public.properties for update to authenticated
  using (
    status = 'submitted'::public.property_status
    and (
      (select private.has_platform_role('officer'::public.app_role))
      or (select private.has_platform_role('platform_admin'::public.app_role))
    )
  )
  with check (
    status in ('approved'::public.property_status, 'rejected'::public.property_status)
    and (
      (select private.has_platform_role('officer'::public.app_role))
      or (select private.has_platform_role('platform_admin'::public.app_role))
    )
  );

drop policy if exists property_private_details_owner_insert_draft on public.property_private_details;
create policy property_private_details_owner_insert_draft
  on public.property_private_details for insert to authenticated
  with check (
    exists (
      select 1 from public.properties p
      where p.id = property_private_details.property_id
        and p.owner_id = (select auth.uid())
        and p.status in ('draft'::public.property_status, 'submitted'::public.property_status)
    )
  );

drop policy if exists property_private_details_officer_review_update on public.property_private_details;
create policy property_private_details_officer_review_update
  on public.property_private_details for update to authenticated
  using (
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
  with check (
    exists (
      select 1 from public.properties p
      where p.id = property_private_details.property_id
        and p.status = 'submitted'::public.property_status
    )
    and (
      (select private.has_platform_role('officer'::public.app_role))
      or (select private.has_platform_role('platform_admin'::public.app_role))
    )
  );

drop policy if exists property_units_owner_insert on public.property_units;
create policy property_units_owner_insert
  on public.property_units for insert to authenticated
  with check (
    exists (
      select 1 from public.properties p
      where p.id = property_units.property_id
        and p.owner_id = (select auth.uid())
        and p.status in ('draft'::public.property_status, 'submitted'::public.property_status)
    )
  );

create or replace function private.record_property_submission_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (recipient_id, title, message, href)
  select distinct rg.user_id, 'Property awaiting review',
    left(new.title || ' was submitted for verification.', 4000), '/review'
  from public.role_grants rg
  where rg.role in ('officer'::public.app_role, 'platform_admin'::public.app_role)
    and rg.scope_type = 'platform' and rg.scope_id is null
    and rg.revoked_at is null and (rg.expires_at is null or rg.expires_at > now());

  insert into private.outbox_events (event_type, aggregate_type, aggregate_id, payload)
  values ('property.submitted', 'property', new.id,
    jsonb_build_object('owner_id', new.owner_id, 'purpose', new.purpose));

  insert into private.audit_events (actor_id, action, entity_type, entity_id, outcome, metadata)
  values (new.owner_id, 'property.submitted', 'property', new.id, 'success',
    jsonb_build_object('purpose', new.purpose));

  return new;
end;
$$;

create or replace function private.record_property_review_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_review_note text;
  v_reviewed_by uuid;
begin
  if old.status = 'submitted'::public.property_status
     and new.status in ('approved'::public.property_status, 'rejected'::public.property_status) then
    select d.review_note, d.reviewed_by
      into v_review_note, v_reviewed_by
      from public.property_private_details d
     where d.property_id = new.id;

    insert into public.notifications (recipient_id, title, message, href)
    values (
      new.owner_id,
      case when new.status = 'approved'::public.property_status
        then 'Property review completed' else 'Property submission needs changes' end,
      left(new.title || ': ' || coalesce(v_review_note, ''), 4000),
      '/dashboard'
    );

    insert into private.outbox_events (event_type, aggregate_type, aggregate_id, payload)
    values (
      case when new.status = 'approved'::public.property_status
        then 'property.approved' else 'property.rejected' end,
      'property', new.id,
      jsonb_build_object('owner_id', new.owner_id, 'reviewed_by', v_reviewed_by)
    );

    insert into private.audit_events (actor_id, action, entity_type, entity_id, outcome, metadata)
    values (
      v_reviewed_by,
      case when new.status = 'approved'::public.property_status
        then 'property.approved' else 'property.rejected' end,
      'property', new.id, 'success',
      jsonb_build_object('owner_id', new.owner_id, 'review_note', v_review_note)
    );
  end if;
  return new;
end;
$$;

revoke all on function private.record_property_submission_event() from public, anon, authenticated;
revoke all on function private.record_property_review_event() from public, anon, authenticated;

drop trigger if exists property_submission_audit_outbox on public.properties;
create trigger property_submission_audit_outbox
  after insert on public.properties
  for each row when (new.status = 'submitted'::public.property_status)
  execute function private.record_property_submission_event();

drop trigger if exists property_review_audit_outbox on public.properties;
create trigger property_review_audit_outbox
  after update of status on public.properties
  for each row
  when (old.status = 'submitted'::public.property_status and new.status in ('approved'::public.property_status, 'rejected'::public.property_status))
  execute function private.record_property_review_event();

create or replace function public.submit_property_listing(
  p_title text, p_description text, p_property_type text,
  p_purpose public.property_purpose, p_region text, p_town text,
  p_suburb text, p_landmarks text, p_digital_address text,
  p_price numeric, p_bedrooms smallint, p_bathrooms numeric,
  p_unit_count integer, p_image_url text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_property_id uuid;
  v_unit_type text;
  v_unit_label text;
  v_index integer;
begin
  if v_actor is null then
    raise exception 'Authentication is required to submit a property.' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.profiles p
     where p.id = v_actor and p.account_type = 'owner'
  ) then
    raise exception 'Only registered property-owner accounts may submit listings.' using errcode = '42501';
  end if;

  if char_length(btrim(coalesce(p_title, ''))) not between 5 and 180
     or char_length(coalesce(p_description, '')) > 12000
     or p_property_type not in ('Apartment', 'House', 'Townhouse', 'Duplex', 'Shared accommodation', 'Hostel', 'Commercial')
     or p_region not in ('Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern', 'Greater Accra', 'North East', 'Northern', 'Oti', 'Savannah', 'Upper East', 'Upper West', 'Volta', 'Western', 'Western North')
     or char_length(btrim(coalesce(p_town, ''))) not between 2 and 120
     or char_length(btrim(coalesce(p_suburb, ''))) not between 2 and 100
     or char_length(btrim(coalesce(p_landmarks, ''))) not between 3 and 300
     or char_length(btrim(coalesce(p_digital_address, ''))) not between 4 and 40
     or p_price is null or p_price <= 0
     or p_bedrooms is null or p_bedrooms not between 0 and 30
     or p_bathrooms is null or p_bathrooms not between 0 and 30
     or p_unit_count is null or p_unit_count not between 1 and 100
     or (p_image_url is not null and (char_length(p_image_url) > 2048 or left(p_image_url, 8) <> 'https://')) then
    raise exception 'The property submission contains invalid or incomplete fields.' using errcode = '22023';
  end if;

  insert into public.properties (
    owner_id, title, description, property_type, purpose, region, town,
    suburb, landmarks, price, currency, bedrooms, bathrooms, image_url, status
  )
  values (
    v_actor, btrim(p_title), btrim(p_description), p_property_type, p_purpose,
    p_region, btrim(p_town), btrim(p_suburb), btrim(p_landmarks),
    p_price, 'GHS', p_bedrooms, p_bathrooms, p_image_url, 'submitted'
  )
  returning id into v_property_id;

  insert into public.property_private_details (property_id, digital_address)
  values (v_property_id, upper(btrim(p_digital_address)));

  v_unit_type := case
    when p_unit_count = 1 then 'home'
    when p_property_type in ('Hostel', 'Shared accommodation') then 'bed'
    when p_property_type = 'Apartment' then 'room'
    else 'unit'
  end;

  for v_index in 1..p_unit_count loop
    v_unit_label := case
      when p_unit_count = 1 then 'Entire property'
      when v_unit_type = 'bed' then 'Bed ' || v_index::text
      when v_unit_type = 'room' then 'Room ' || v_index::text
      else 'Unit ' || v_index::text
    end;

    insert into public.property_units (property_id, label, unit_type, price, currency, status)
    values (v_property_id, v_unit_label, v_unit_type, p_price, 'GHS', 'vacant');
  end loop;

  return v_property_id;
end;
$$;

revoke all on function public.submit_property_listing(
  text, text, text, public.property_purpose, text, text, text, text,
  text, numeric, smallint, numeric, integer, text
) from public, anon, authenticated;
grant execute on function public.submit_property_listing(
  text, text, text, public.property_purpose, text, text, text, text,
  text, numeric, smallint, numeric, integer, text
) to authenticated;

create or replace function public.review_property_submission(
  p_property_id uuid, p_decision public.property_status, p_review_note text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
begin
  if v_actor is null then
    raise exception 'Authentication is required to review a property.' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.role_grants rg
    where rg.user_id = v_actor
      and rg.role in ('officer'::public.app_role, 'platform_admin'::public.app_role)
      and rg.scope_type = 'platform' and rg.scope_id is null
      and rg.revoked_at is null and (rg.expires_at is null or rg.expires_at > now())
  ) then
    raise exception 'An active platform review grant is required.' using errcode = '42501';
  end if;

  if p_decision not in ('approved'::public.property_status, 'rejected'::public.property_status)
     or char_length(btrim(coalesce(p_review_note, ''))) not between 10 and 1000 then
    raise exception 'Choose an allowed review decision and provide a review note between 10 and 1000 characters.' using errcode = '22023';
  end if;

  perform 1 from public.properties p
   where p.id = p_property_id and p.status = 'submitted'
   for update;

  if not found then
    raise exception 'The property is not awaiting review or has already been processed.' using errcode = 'P0002';
  end if;

  if p_decision = 'approved' and not exists (
    select 1 from public.property_units u
     where u.property_id = p_property_id and u.status = 'vacant'
  ) then
    raise exception 'A property must have at least one vacant unit before publication.' using errcode = '22023';
  end if;

  update public.property_private_details
     set review_note = btrim(p_review_note), reviewed_by = v_actor, reviewed_at = now()
   where property_id = p_property_id;

  if not found then
    raise exception 'Private property review details are missing.' using errcode = 'P0002';
  end if;

  update public.properties set status = p_decision where id = p_property_id;
end;
$$;

revoke all on function public.review_property_submission(uuid, public.property_status, text)
  from public, anon, authenticated;
grant execute on function public.review_property_submission(uuid, public.property_status, text)
  to authenticated;
