-- Supabase's default privileges can be broader than the application needs.
-- Replace table-wide API grants with an explicit allow-list and harden future objects.

alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated;

revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;
revoke all on all sequences in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
grant select on public.role_grants to authenticated;

grant select (
  id, owner_id, title, description, property_type, purpose, region, town,
  suburb, landmarks, price, currency, bedrooms, bathrooms, floor_area_sqm,
  status, created_at, updated_at
) on public.properties to authenticated;
grant insert (
  owner_id, title, description, property_type, purpose, region, town,
  suburb, landmarks, price, currency, bedrooms, bathrooms, floor_area_sqm
) on public.properties to authenticated;
grant update (
  title, description, property_type, purpose, region, town, suburb,
  landmarks, price, currency, bedrooms, bathrooms, floor_area_sqm
) on public.properties to authenticated;

grant select (
  id, title, description, property_type, purpose, region, town, suburb,
  landmarks, price, currency, bedrooms, bathrooms, floor_area_sqm, status, created_at
) on public.properties to anon;

grant select on public.property_units to authenticated;
grant insert (property_id, label, unit_type, price, currency)
  on public.property_units to authenticated;
grant update (label, unit_type, price, currency)
  on public.property_units to authenticated;
grant select (id, property_id, label, unit_type, price, currency, status)
  on public.property_units to anon;

grant select, insert on public.viewing_requests to authenticated;
grant select, insert, delete on public.property_favorites to authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

grant select on public.property_private_details to authenticated;
grant insert (property_id, digital_address)
  on public.property_private_details to authenticated;
grant update (digital_address)
  on public.property_private_details to authenticated;

grant select on public.public_property_listings to anon, authenticated;

grant usage on schema private to service_role;
grant all on all tables in schema public to service_role;
grant all on all tables in schema private to service_role;
grant all on all sequences in schema public to service_role;
grant all on all sequences in schema private to service_role;
grant execute on function private.has_platform_role(public.app_role) to authenticated;
