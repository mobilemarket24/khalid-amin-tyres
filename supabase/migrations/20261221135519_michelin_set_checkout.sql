-- This one authorised campaign is separate from ordinary catalogue prices.
-- Only a customer's confirmed order can create a new unpaid row. No backfill.
create function public.website_submit_michelin_2025(
 p_id uuid, p_slug text, p_branch text, p_units integer,
 p_name text, p_phone text, p_language text, p_contact boolean,
 p_expected_total numeric, p_preference text, p_fitting text,
 p_area text, p_day date, p_time text
) returns text
language plpgsql security definer set search_path = ''
as $function$
declare
  campaign constant text := 'michelin-primacy-suv-plus-275-60r20-115h-2025';
  product_key constant uuid := '200a6906-4175-48d1-9a25-ad0ee43b22bc';
  total constant numeric(12,2) := 2799.00;
  starts_at constant timestamptz := timestamptz '2026-12-21 14:10:00+04';
  ends_at constant timestamptz := timestamptz '2026-12-31 14:10:00+04';
  placed_at timestamptz;
  name_clean text := btrim(p_name);
  preference text := coalesce(p_preference,'branch');
  previous public.website_orders%rowtype;
  ref_no text;
  amount numeric;
begin
  if p_id is null or p_slug is distinct from campaign or p_units is distinct from 4
     or p_branch is null or p_branch not in ('sharjah','dubai')
     or p_language is null or p_language not in ('en','ar')
     or (p_preference is not null and p_preference not in ('geidea','tabby'))
     or p_contact is not true or name_clean is null or length(name_clean) not between 2 and 80
     or name_clean ~ '[[:cntrl:]<>]' or p_phone is null or p_phone !~ '^9715[0-9]{8}$'
  then raise exception using errcode='22023',message='invalid_order'; end if;
  if p_fitting is distinct from 'branch' or p_area is not null or p_day is not null or p_time is not null
  then raise exception using errcode='22023',message='invalid_fitting'; end if;
  if p_expected_total is distinct from total
  then raise exception using errcode='22023',message='price_changed'; end if;

  -- Share the existing checkout's per-phone lock and submission limit across endpoints.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_phone,51));
  select * into previous from public.website_orders where id=p_id;
  if found then
    if previous.branch_id=p_branch and previous.product_id=product_key and previous.phone=p_phone
       and previous.customer_name=name_clean and previous.language=p_language
       and previous.units=4 and previous.total_aed=total
       and previous.product_snapshot->>'campaign'=campaign
       and previous.product_snapshot->>'payment_request'=preference
    then return previous.ref; end if;
    raise exception using errcode='22023',message='duplicate_order';
  end if;
  if (select count(*) from public.website_orders where phone=p_phone
       and created_at > clock_timestamp()-interval '15 minutes') >= 6
  then raise exception using errcode='22023',message='too_many_orders'; end if;

  -- Bind only to the exact stock record backing this independently published offer.
  -- Do not activate the draft product, use its draft price or expose general draft lookup.
  perform 1 from public.products p
    join public.product_branch_availability a on a.product_id=p.id and a.branch_id=p_branch
    join public.branches b on b.id=a.branch_id and b.is_active
    where p.id=product_key and p.status in ('draft','active') and p.product_type='tyre'
      and p.slug='michelin-primacy-suv-plus-275-60r20-115h'
      and p.model='Primacy SUV+' and p.size_display='275/60R20'
      and p.load_index='115' and p.speed_rating='H'
      and (p.manufacture_year is null or p.manufacture_year=2025)
      and (nullif(p.tire_year,'') is null or p.tire_year='2025')
      and a.availability_status in ('in_stock','limited') and (a.quantity is null or a.quantity>=4)
    for share of p,a,b;
  if not found then raise exception using errcode='22023',message='item_unavailable'; end if;
  if preference='tabby' and not exists(
    select 1 from public.website_tabby_branches where branch_id=p_branch)
  then raise exception using errcode='22023',message='tabby_unavailable'; end if;

  -- Check wall time after all lock waits. Never silently charge a different amount.
  placed_at := clock_timestamp();
  if placed_at<starts_at or placed_at>=ends_at
  then raise exception using errcode='22023',message='offer_expired'; end if;

  ref_no := 'WEB-'||upper(replace(p_id::text,'-',''));
  insert into public.website_orders(
    id,ref,created_at,branch_id,product_id,product_snapshot,customer_name,phone,
    language,contact_consent_at,units,unit_aed,requested_payment_method,status,fitting_request
  ) values (
    p_id,ref_no,placed_at,p_branch,product_key,
    jsonb_build_object(
      'title','Michelin Primacy SUV+ 115H','size','275/60R20','year','2025',
      'slug',campaign,'campaign',campaign,'payment_request',preference,
      'vat_included',true,'free_services',jsonb_build_array('fitting','balancing','valves'),
      'oil_change_percent',20,'ends_at',ends_at
    ),
    name_clean,p_phone,p_language,placed_at,4,total/4,
    case when preference='tabby' then 'tabby' end,'unpaid',
    jsonb_build_object('mode','branch','area',null,'day',null,'time',null)
  )
  on conflict(id) do nothing returning total_aed into amount;
  if not found then raise exception using errcode='22023',message='retry_order'; end if;
  if amount is distinct from total then raise exception using errcode='22023',message='price_changed'; end if;
  return ref_no;
end;
$function$;
revoke all on function public.website_submit_michelin_2025(uuid,text,text,integer,text,text,text,boolean,numeric,text,text,text,date,text) from public,anon,authenticated;
grant execute on function public.website_submit_michelin_2025(uuid,text,text,integer,text,text,text,boolean,numeric,text,text,text,date,text) to anon,authenticated;
