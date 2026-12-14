-- Apply once, after website_orders_tabby.sql and before deploying the new form.
-- Older clients and rim orders keep the existing contract and a NULL request.
begin;
alter table public.website_orders add column fitting_request jsonb;

create function public.website_submit_order_v3(
  p_id uuid, p_slug text, p_branch text, p_units integer,
  p_name text, p_phone text, p_language text, p_contact boolean,
  p_expected_total numeric, p_preference text, p_fitting text,
  p_area text, p_day date, p_time text
) returns text language plpgsql security definer set search_path = '' as $$
declare
  local_now timestamp := pg_catalog.timezone('Asia/Dubai', now());
  clean_area text := nullif(btrim(p_area),'');
  details jsonb;
  previous jsonb;
  order_ref text;
  retry boolean;
begin
  if p_id is null or p_phone is null or p_phone !~ '^9715[0-9]{8}$'
    or p_fitting is null or p_fitting not in ('branch','mobile')
    or (p_fitting='branch' and clean_area is not null)
    or (p_fitting='mobile' and (clean_area is null or length(clean_area) not between 2 and 64
      or clean_area ~ '[[:cntrl:]<>]' or clean_area !~ '[a-zA-Z0-9ء-ي]'))
    or (p_day is null) <> (p_time is null)
    or (p_time is not null and p_time !~ '^(09|1[0-9]|2[0-2]):(00|30)$')
  then raise exception using errcode='22023',message='invalid_fitting'; end if;
  details := jsonb_build_object('mode', p_fitting,'area',clean_area,'day',p_day,'time',p_time);
  -- Use the same lock as v2. A retry must never change a previously issued order.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_phone,51));
  select fitting_request into previous from public.website_orders where id=p_id;
  retry := found;
  if not retry and p_day is not null and (not isfinite(p_day) or p_day < local_now::date
    or p_day > local_now::date + 30 or (p_day = local_now::date and p_time::time <= local_now::time))
  then raise exception using errcode='22023',message='invalid_fitting'; end if;
  -- v2 checks the price, branch stock, contact consent, customer, rate limit and Tabby.
  order_ref := public.website_submit_order_v2(p_id,p_slug,p_branch,p_units,p_name,p_phone,
    p_language,p_contact,p_expected_total,p_preference);
  if retry then
    if previous is distinct from details then
      raise exception using errcode='22023',message='duplicate_order';
    end if;
  else
    update public.website_orders o set fitting_request=details
    from public.products p where o.id=p_id and p.id=o.product_id and p.product_type='tyre'
      and o.fitting_request is null;
    if not found then raise exception using errcode='22023',message='invalid_fitting'; end if;
  end if;
  return order_ref;
end $$;

revoke all on function public.website_submit_order_v3(uuid,text,text,integer,text,text,text,boolean,numeric,text,text,text,date,text) from public,anon,authenticated;
grant execute on function public.website_submit_order_v3(uuid,text,text,integer,text,text,text,boolean,numeric,text,text,text,date,text) to anon,authenticated;
commit;
