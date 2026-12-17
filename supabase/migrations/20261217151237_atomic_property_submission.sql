alter table public.properties
  add column if not exists image_url text;

alter table public.properties
  add constraint properties_image_url_https
  check (
    image_url is null
    or (char_length(image_url) <= 2048 and left(image_url, 8) = 'https://')
  );

grant select (image_url) on public.properties to anon, authenticated;

create or replace view public.public_property_listings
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
  u.currency as unit_currency,
  p.image_url
from public.properties p
join public.property_units u on u.property_id = p.id
where p.status = 'approved'
  and u.status = 'vacant';

grant select on public.public_property_listings to anon, authenticated;

create or replace function public.submit_property_listing(
  p_title text,
  p_description text,
  p_property_type text,
  p_purpose public.property_purpose,
  p_region text,
  p_town text,
  p_suburb text,
  p_landmarks text,
  p_digital_address text,
  p_price numeric,
  p_bedrooms smallint,
  p_bathrooms numeric,
  p_unit_count integer,
  p_image_url text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_property_id uuid;
  v_owner_name text;
  v_unit_type text;
  v_unit_label text;
  v_index integer;
begin
  if v_actor is null then
    raise exception 'Authentication is required to submit a property.'
      using errcode = '42501';
  end if;

  select p.full_name
    into v_owner_name
    from public.profiles p
   where p.id = v_actor
     and p.account_type = 'owner';

  if not found then
    raise exception 'Only registered property-owner accounts may submit listings.'
      using errcode = '42501';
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
     or (p_image_url is not null and (
       char_length(p_image_url) > 2048 or left(p_image_url, 8) <> 'https://'
     )) then
    raise exception 'The property submission contains invalid or incomplete fields.'
      using errcode = '22023';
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

    insert into public.property_units (
      property_id, label, unit_type, price, currency, status
    )
    values (
      v_property_id, v_unit_label, v_unit_type, p_price, 'GHS', 'vacant'
    );
  end loop;

  insert into public.notifications (recipient_id, title, message, href)
  select distinct
    rg.user_id,
    'Property awaiting review',
    left(btrim(p_title) || ' was submitted for verification.', 4000),
    '/review'
  from public.role_grants rg
  where rg.role in ('officer'::public.app_role, 'platform_admin'::public.app_role)
    and rg.scope_type = 'platform'
    and rg.scope_id is null
    and rg.revoked_at is null
    and (rg.expires_at is null or rg.expires_at > now());

  insert into private.outbox_events (
    event_type, aggregate_type, aggregate_id, payload
  )
  values (
    'property.submitted',
    'property',
    v_property_id,
    jsonb_build_object('owner_id', v_actor, 'purpose', p_purpose)
  );

  insert into private.audit_events (
    actor_id, action, entity_type, entity_id, outcome, metadata
  )
  values (
    v_actor, 'property.submitted', 'property', v_property_id, 'success',
    jsonb_build_object('purpose', p_purpose, 'unit_count', p_unit_count)
  );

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
