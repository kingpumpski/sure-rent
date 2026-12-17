create or replace function public.review_property_submission(
  p_property_id uuid,
  p_decision public.property_status,
  p_review_note text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_owner_id uuid;
  v_title text;
begin
  if v_actor is null then
    raise exception 'Authentication is required to review a property.'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
      from public.role_grants rg
     where rg.user_id = v_actor
       and rg.role in ('officer'::public.app_role, 'platform_admin'::public.app_role)
       and rg.scope_type = 'platform'
       and rg.scope_id is null
       and rg.revoked_at is null
       and (rg.expires_at is null or rg.expires_at > now())
  ) then
    raise exception 'An active platform review grant is required.'
      using errcode = '42501';
  end if;

  if p_decision not in ('approved'::public.property_status, 'rejected'::public.property_status)
     or char_length(btrim(coalesce(p_review_note, ''))) not between 10 and 1000 then
    raise exception 'Choose an allowed review decision and provide a review note between 10 and 1000 characters.'
      using errcode = '22023';
  end if;

  select p.owner_id, p.title
    into v_owner_id, v_title
    from public.properties p
   where p.id = p_property_id
     and p.status = 'submitted'
   for update;

  if not found then
    raise exception 'The property is not awaiting review or has already been processed.'
      using errcode = 'P0002';
  end if;

  if p_decision = 'approved' and not exists (
    select 1 from public.property_units u
     where u.property_id = p_property_id
       and u.status = 'vacant'
  ) then
    raise exception 'A property must have at least one vacant unit before publication.'
      using errcode = '22023';
  end if;

  update public.properties
     set status = p_decision,
         review_note = btrim(p_review_note),
         reviewed_by = v_actor,
         reviewed_at = now()
   where id = p_property_id;

  insert into public.notifications (recipient_id, title, message, href)
  values (
    v_owner_id,
    case when p_decision = 'approved' then 'Property review completed' else 'Property submission needs changes' end,
    left(v_title || ': ' || btrim(p_review_note), 4000),
    '/dashboard'
  );

  insert into private.outbox_events (
    event_type, aggregate_type, aggregate_id, payload
  )
  values (
    case when p_decision = 'approved' then 'property.approved' else 'property.rejected' end,
    'property',
    p_property_id,
    jsonb_build_object('owner_id', v_owner_id, 'reviewed_by', v_actor)
  );

  insert into private.audit_events (
    actor_id, action, entity_type, entity_id, outcome, metadata
  )
  values (
    v_actor,
    case when p_decision = 'approved' then 'property.approved' else 'property.rejected' end,
    'property',
    p_property_id,
    'success',
    jsonb_build_object('owner_id', v_owner_id, 'review_note', btrim(p_review_note))
  );
end;
$$;

revoke all on function public.review_property_submission(
  uuid, public.property_status, text
) from public, anon, authenticated;

grant execute on function public.review_property_submission(
  uuid, public.property_status, text
) to authenticated;
