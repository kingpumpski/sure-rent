begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(46);

select extensions.ok(
  (select count(*) = 10
   from pg_class c
   join pg_namespace n on n.oid = c.relnamespace
   where n.nspname in ('public', 'private')
     and c.relkind in ('r', 'p')
     and c.relrowsecurity),
  'RLS is enabled on all ten application tables'
);

select extensions.ok(
  (select 'security_invoker=true' = any(coalesce(c.reloptions, array[]::text[]))
   from pg_class c
   join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relname = 'public_property_listings'
     and c.relkind = 'v'),
  'Public listing view uses security_invoker'
);

select extensions.ok(
  has_table_privilege('anon', 'public.public_property_listings', 'select'),
  'Anonymous users can select the curated public listing view'
);

select extensions.ok(
  not has_table_privilege('anon', 'public.properties', 'select'),
  'Anonymous users do not have table-wide property access'
);

select extensions.ok(
  not has_column_privilege('anon', 'public.properties', 'owner_id', 'select'),
  'Anonymous users cannot read property owner IDs'
);

select extensions.ok(
  has_column_privilege('anon', 'public.properties', 'title', 'select'),
  'Anonymous users can read curated property titles'
);

select extensions.ok(
  not has_table_privilege('anon', 'public.property_private_details', 'select'),
  'Anonymous users cannot read private property details'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'public.properties', 'select'),
  'Authenticated users do not receive table-wide property access'
);

select extensions.ok(
  has_column_privilege('authenticated', 'public.properties', 'owner_id', 'select'),
  'Authenticated property workflows can read the owner scope column'
);

select extensions.ok(
  has_table_privilege('authenticated', 'public.property_private_details', 'select'),
  'Authenticated users have private-detail table access subject to RLS'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'public.role_grants', 'insert'),
  'Authenticated users cannot grant themselves roles'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'public.role_grants', 'update'),
  'Authenticated users cannot modify role grants'
);

select extensions.ok(
  exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'properties'
      and policyname = 'properties_update_owner_or_officer'
      and cmd = 'UPDATE'
      and qual like '%has_platform_role%'
      and with_check like '%has_platform_role%'
      and with_check like '%has_current_review_evidence%'
      and with_check like '%reviewed_by%'
  ),
  'Property lifecycle updates require an officer grant and attributed review evidence'
);

select extensions.ok(
  not has_column_privilege('authenticated', 'public.properties', 'owner_id', 'update'),
  'Browser clients cannot reassign property ownership'
);

select extensions.ok(
  not has_column_privilege('authenticated', 'public.property_units', 'status', 'update'),
  'Browser clients cannot directly change unit availability'
);

select extensions.ok(
  has_column_privilege('authenticated', 'public.property_units', 'status', 'insert')
  and exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'property_units'
      and policyname = 'property_units_owner_insert'
      and with_check like '%vacant%'
  ),
  'Owners can only create units in vacant status'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'public.notifications', 'insert'),
  'Browser clients cannot manufacture notifications'
);

select extensions.ok(
  has_column_privilege('authenticated', 'public.notifications', 'read_at', 'update'),
  'Recipients can update their notification read timestamp subject to RLS'
);

select extensions.ok(
  not has_table_privilege('anon', 'private.audit_events', 'select'),
  'Anonymous users cannot read the private audit ledger'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'private.outbox_events', 'select'),
  'Authenticated users cannot read the private outbox'
);

select extensions.ok(
  has_table_privilege('service_role', 'private.audit_events', 'insert'),
  'Trusted backend role can append audit events'
);

select extensions.ok(
  not has_function_privilege('anon', 'private.has_platform_role(public.app_role)', 'execute'),
  'Anonymous users cannot execute the role resolver'
);

select extensions.ok(
  has_function_privilege('authenticated', 'private.has_platform_role(public.app_role)', 'execute'),
  'Authenticated RLS policies can execute the role resolver'
);

select extensions.ok(
  exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'account_type'
  ),
  'Profiles persist a tenant or owner account category'
);

select extensions.ok(
  not has_column_privilege('authenticated', 'public.profiles', 'account_type', 'update'),
  'Users cannot promote or change their own account category'
);

select extensions.ok(
  exists (
    select 1
    from pg_trigger
    where tgrelid = 'auth.users'::regclass
      and tgname = 'on_auth_user_created_profile'
      and not tgisinternal
  ),
  'New Auth users receive a profile through the database trigger'
);

select extensions.ok(
  exists (
    select 1
    from pg_proc p
    where p.oid = 'private.handle_new_auth_user()'::regprocedure
      and p.prosecdef
      and coalesce(array_to_string(p.proconfig, ','), '') like '%search_path=%'
  ),
  'Profile provisioning trigger has a fixed search path'
);

select extensions.ok(
  exists (
    select 1 from pg_constraint
    where conrelid = 'public.properties'::regclass
      and conname = 'properties_image_url_https'
  ),
  'Listing image URLs are constrained to HTTPS'
);

select extensions.ok(
  exists (
    select 1 from pg_proc
    where oid = 'public.submit_property_listing(text,text,text,public.property_purpose,text,text,text,text,text,numeric,smallint,numeric,integer,text)'::regprocedure
      and not prosecdef
  ),
  'Property submission command runs with caller privileges'
);

select extensions.ok(
  exists (
    select 1 from pg_proc
    where oid = 'public.submit_property_listing(text,text,text,public.property_purpose,text,text,text,text,text,numeric,smallint,numeric,integer,text)'::regprocedure
      and coalesce(array_to_string(proconfig, ','), '') like '%search_path=%'
  ),
  'Property submission command has a fixed search path'
);

select extensions.ok(
  not has_function_privilege('anon', 'public.submit_property_listing(text,text,text,public.property_purpose,text,text,text,text,text,numeric,smallint,numeric,integer,text)', 'execute'),
  'Anonymous users cannot submit properties'
);

select extensions.ok(
  has_function_privilege('authenticated', 'public.submit_property_listing(text,text,text,public.property_purpose,text,text,text,text,text,numeric,smallint,numeric,integer,text)', 'execute'),
  'Authenticated users can invoke the owner-checked submission command'
);

select extensions.ok(
  exists (
    select 1 from pg_proc
    where oid = 'public.review_property_submission(uuid,public.property_status,text)'::regprocedure
      and not prosecdef
      and coalesce(array_to_string(proconfig, ','), '') like '%search_path=%'
  ),
  'Property review command runs with caller privileges and a fixed search path'
);

select extensions.ok(
  not has_function_privilege('anon', 'public.review_property_submission(uuid,public.property_status,text)', 'execute'),
  'Anonymous users cannot review property submissions'
);

select extensions.ok(
  has_function_privilege('authenticated', 'public.review_property_submission(uuid,public.property_status,text)', 'execute'),
  'Authenticated callers can invoke review command subject to active officer grants'
);

select extensions.ok(
  exists (
    select 1 from pg_proc
    where oid = 'private.record_property_submission_event()'::regprocedure
      and prosecdef
      and coalesce(array_to_string(proconfig, ','), '') like '%search_path=%'
  ),
  'Submission side effects run in a private fixed-search-path trigger'
);

select extensions.ok(
  exists (
    select 1 from pg_proc
    where oid = 'private.record_property_review_event()'::regprocedure
      and prosecdef
      and coalesce(array_to_string(proconfig, ','), '') like '%search_path=%'
  ),
  'Review side effects run in a private fixed-search-path trigger'
);

select extensions.ok(
  not has_function_privilege('authenticated', 'private.record_property_submission_event()', 'execute')
  and not has_function_privilege('authenticated', 'private.record_property_review_event()', 'execute'),
  'Authenticated users cannot directly execute private trigger functions'
);

select extensions.ok(
  exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'property_private_details'
      and column_name in ('review_note', 'reviewed_by', 'reviewed_at')
    group by table_name
    having count(*) = 3
  ),
  'Review evidence and reviewer identity are stored in private property details'
);

select extensions.ok(
  has_column_privilege('authenticated', 'public.properties', 'status', 'update'),
  'Property status update privilege is constrained by RLS rather than table-wide access'
);

select extensions.ok(
  has_column_privilege('authenticated', 'public.properties', 'image_url', 'insert')
  and has_column_privilege('authenticated', 'public.properties', 'status', 'insert'),
  'Submission command has only the additional columns needed for pending submissions'
);

select extensions.ok(
  exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'property_private_details'
      and policyname = 'property_private_details_update_owner_or_officer'
      and cmd = 'UPDATE'
      and qual like '%has_platform_role%'
      and with_check like '%reviewed_by%'
      and with_check like '%review_note%'
  ),
  'Only officers can update private review evidence and must identify themselves with a substantive note'
);

select extensions.ok(
  not has_function_privilege('anon', 'private.record_property_review_event()', 'execute'),
  'Anonymous users cannot execute private review triggers'
);

select extensions.ok(
  exists (
    select 1 from pg_proc
    where oid = 'private.has_current_review_evidence(uuid)'::regprocedure
      and prosecdef
      and coalesce(array_to_string(proconfig, ','), '') like '%search_path=%'
  ),
  'Review evidence lookup uses a private fixed-search-path helper'
);

select extensions.ok(
  has_function_privilege('authenticated', 'private.has_current_review_evidence(uuid)', 'execute'),
  'Authenticated RLS checks can call the private review evidence helper'
);

select extensions.ok(
  not has_function_privilege('anon', 'private.has_current_review_evidence(uuid)', 'execute'),
  'Anonymous users cannot call the private review evidence helper'
);

select * from extensions.finish();

rollback;
