-- New, initially empty admin data. This migration does not update any catalogue rows.
-- All mutations are explicit, version-checked admin RPCs. No stock writes, triggers or jobs.
create table public.kat_price_offers (
  uid uuid primary key,
  id uuid not null, -- products.id, with no FK side effects on existing catalogue operations
  deal numeric not null check (deal > 0 and deal < 40000000 and deal = round(deal,2)),
  factor integer not null check (factor in (1,4)),
  "start" bigint not null,
  "end" bigint not null check ("end" > "start" and "start" >= 0 and "end" < 253402300800000),
  branches text[] not null check (
    cardinality(branches) between 1 and 2 and array_ndims(branches) = 1 and
    branches <@ array['sharjah','dubai']::text[]
  ),
  services text[] not null check (
    cardinality(services) <= 3 and coalesce(array_ndims(services),1) = 1 and
    services <@ array['نصب','بالانس','والف']::text[]
  ),
  oil numeric not null check (oil between 0 and 100 and oil = round(oil,2)),
  stopped boolean not null default false
);
create index kat_price_offers_product on public.kat_price_offers(id,"end") where not stopped;

create table public.kat_price_history (
  version bigint primary key,
  at_ms bigint not null,
  admin_id uuid not null,
  undo_of bigint,
  prices jsonb not null,
  deals jsonb not null,
  before_products jsonb not null,
  after_products jsonb not null,
  before_offers jsonb not null,
  after_offers jsonb not null
);
alter table public.kat_price_offers enable row level security;
alter table public.kat_price_history enable row level security;
revoke all on public.kat_price_offers,public.kat_price_history from public,anon,authenticated;

-- The seven highlights in rimCollection.ts have per-piece storage and set display.
-- The two staggeredTyres.ts kits have both stock and prices stored per complete kit.
create function public.kat_pricing_pack(product_slug text)
returns integer language sql immutable security invoker set search_path='' as $$
  select case
    when product_slug in (
      'silver-1063-17x8-5-6x139-7-et0',
      'titania-5643-pm2-nut-17x8-5-6x135-et0',
      'titania-5643-xtreme-17x9-6x135-et0',
      'method-1056-silver-17x8-5-5x127-et0',
      '7seven-1742-17x9-5x127-et0-matte-black',
      'titania-tba-pm2-17x9-5-5x127-et-38',
      'titania-ff2131-u4b-17x9-5x127-et-12'
    ) then 4
    when product_slug in (
      'yokohama-bluearth-gt-ae51-225-40r19-255-35r19-set-2026',
      'pirelli-p-zero-pz4-l-lamborghini-urus-23-inch-set-2025'
    ) then 0
    else 1
  end
$$;

create function public.kat_pricing_branches(product_id_arg uuid,requested text[],required_qty integer)
returns text[] language sql stable security invoker set search_path='' as $$
  select array(
    select distinct b.branch_id::text
      from public.product_branch_availability b
     where b.product_id = product_id_arg
       and b.branch_id::text = any(requested)
       and b.availability_status in ('in_stock','limited')
       and (b.quantity is null or b.quantity >= required_qty)
     order by 1
  )
$$;

-- Public read projection for one visible product. No future offers, private IDs or quantities.
create function public.kat_active_offers(product_slug text)
returns jsonb language sql stable security definer set search_path='' as $$
  with instant as (
    select floor(extract(epoch from statement_timestamp())*1000)::bigint as ms
  ), matched as (
    select o.*,greatest(1,public.kat_pricing_pack(p.slug)) * o.factor as qty,
           coalesce(p.price,p.price_aed) as amount
      from public.products p join public.kat_price_offers o on p.id = o.id
      cross join instant t
     where p.slug=product_slug and p.status='active' and p.price_visible is not false
       and p.product_type in ('rim','tyre') and not o.stopped
       and o."start" <= t.ms and t.ms < o."end"
       and (o.factor=1 or public.kat_pricing_pack(p.slug)=1)
  ), eligible as (
    select m.*,public.kat_pricing_branches(m.id,m.branches,m.qty) as available
      from matched m where m.deal < m.amount*m.qty
  )
  select jsonb_build_object(
    'now',(select ms from instant),
    'offers',coalesce(jsonb_agg(jsonb_build_object(
      'deal',e.deal,'factor',e.factor,'start',e."start",'end',e."end",
      'branches',e.available,'services',e.services,'oil',e.oil,'base',e.amount*e.qty
    ) order by e."end",e.uid),'[]'::jsonb)
  ) from eligible e where cardinality(e.available)>0
$$;

create function public.kat_pricing_state()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if auth.uid() is null or public.is_admin() is not true then
    raise exception 'KAT_FORBIDDEN' using errcode='42501';
  end if;
  return jsonb_build_object(
    'version',coalesce((select max(version) from public.kat_price_history),0),
    'offers',coalesce((
      select jsonb_agg(to_jsonb(o) order by o."end" desc,o.uid)
        from public.kat_price_offers o join public.products p on p.id=o.id
       where p.status='active' and p.price_visible is not false
         and p.product_type in ('rim','tyre') and coalesce(p.price,p.price_aed)>0
    ),'[]'::jsonb),
    'history',coalesce((
      select jsonb_agg(jsonb_build_object(
        'version',h.version,'at',h.at_ms,'undoOf',h.undo_of,'prices',h.prices,'deals',h.deals
      ) order by h.version desc)
        from (select version,at_ms,undo_of,prices,deals from public.kat_price_history
              order by version desc limit 50) h
    ),'[]'::jsonb)
  );
end
$$;

-- Internal normalized snapshot, including both raw price columns and the original nulls.
create function public.kat_pricing_snapshot(product_ids uuid[])
returns jsonb language sql stable security invoker set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,'slug',p.slug,'a',p.price,'b',p.price_aed,'stamp',extract(epoch from p.updated_at)
  ) order by p.id),'[]'::jsonb)
  from public.products p
  where p.id=any(product_ids) and p.status='active' and p.price_visible is not false
    and p.product_type in ('rim','tyre') and coalesce(p.price,p.price_aed)>0
$$;


create function public.kat_pricing_commit(payload jsonb)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  current_version bigint;
  prior public.kat_price_history%rowtype;
  undo boolean;
  prices_in jsonb;
  offers_in jsonb;
  product_ids uuid[];
  offer_ids uuid[];
  next_prices jsonb;
  next_offers jsonb;
  prev_products jsonb;
  post_products jsonb;
  prev_offers jsonb;
  post_offers jsonb;
  journal_prices jsonb;
  journal_deals jsonb;
  time_ms bigint;
  changed integer;
begin
  if auth.uid() is null or public.is_admin() is not true then
    raise exception 'KAT_FORBIDDEN' using errcode='42501';
  end if;
  if jsonb_typeof(payload) is distinct from 'object'
     or jsonb_typeof(payload->'version') is distinct from 'number'
     or coalesce(jsonb_typeof(payload->'undo'),'boolean') <> 'boolean' then
    raise exception 'KAT_INVALID';
  end if;
  undo := coalesce((payload->>'undo')::boolean,false);
  prices_in := coalesce(payload->'prices','[]'::jsonb);
  offers_in := coalesce(payload->'offers','[]'::jsonb);
  if jsonb_typeof(prices_in) <> 'array' or jsonb_typeof(offers_in) <> 'array'
     or jsonb_array_length(prices_in)>2000 or jsonb_array_length(offers_in)>1000
     or undo <> (prices_in='[]'::jsonb and offers_in='[]'::jsonb) then
    raise exception 'KAT_INVALID';
  end if;

  -- Serialize price-manager commits only. Old editor writes are guarded by product locks below.
  lock table public.kat_price_history in share row exclusive mode;
  select coalesce(max(version),0) into current_version from public.kat_price_history;
  if current_version <> (payload->>'version')::numeric then raise exception 'KAT_STALE'; end if;

  if undo then
    select * into prior from public.kat_price_history where version=current_version;
    if not found or prior.undo_of is not null then raise exception 'KAT_NO_UNDO'; end if;
    product_ids := array(select (x->>'id')::uuid from jsonb_array_elements(prior.after_products) x);
    offer_ids := array(select (x->>'uid')::uuid from jsonb_array_elements(prior.after_offers) x);
    select coalesce(jsonb_agg(x),'[]'::jsonb) into next_prices
      from jsonb_array_elements(prior.before_products) x
     where exists(select 1 from jsonb_array_elements(prior.prices) y where y->>'id'=x->>'id');
    next_offers := prior.before_offers;
  else
    if exists(
      select 1 from jsonb_array_elements(prices_in || offers_in) x
      where jsonb_typeof(x)<>'object' or not (x ?& array['id','slug','old','alt'])
        or jsonb_typeof(x->'id')<>'string' or jsonb_typeof(x->'slug')<>'string'
        or jsonb_typeof(x->'old') not in ('number','null')
        or jsonb_typeof(x->'alt') not in ('number','null')
    ) or exists(
      select 1 from jsonb_array_elements(prices_in) x
      where jsonb_typeof(x->'price') is distinct from 'number'
         or (x->>'price')::numeric <= 0 or (x->>'price')::numeric > 9999999
         or (x->>'price')::numeric <> round((x->>'price')::numeric,2)
    ) or exists(
      select 1 from jsonb_array_elements(offers_in) x
      where not (x ?& array['uid','deal','factor','start','end','branches','services','oil'])
        or jsonb_typeof(x->'uid')<>'string' or jsonb_typeof(x->'deal')<>'number'
        or jsonb_typeof(x->'factor')<>'number' or jsonb_typeof(x->'start')<>'number'
        or jsonb_typeof(x->'end')<>'number' or jsonb_typeof(x->'oil')<>'number'
        or jsonb_typeof(x->'branches')<>'array' or jsonb_typeof(x->'services')<>'array'
        or coalesce(jsonb_typeof(x->'stopped'),'boolean')<>'boolean'
    ) or (select count(distinct (x->>'id')::uuid) from jsonb_array_elements(prices_in) x) <> jsonb_array_length(prices_in)
      or (select count(distinct (x->>'uid')::uuid) from jsonb_array_elements(offers_in) x) <> jsonb_array_length(offers_in)
    then raise exception 'KAT_INVALID'; end if;
    offer_ids := array(select (x->>'uid')::uuid from jsonb_array_elements(offers_in) x);
    product_ids := array(
      select (x->>'id')::uuid from jsonb_array_elements(prices_in || offers_in) x
      union select o.id from public.kat_price_offers o where o.uid=any(offer_ids)
    );
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',x->'id','a',x->'price','b',x->'price'
    )),'[]'::jsonb) into next_prices from jsonb_array_elements(prices_in) x;
    next_offers := offers_in;
  end if;

  perform p.id from public.products p where p.id=any(product_ids) order by p.id for update;
  prev_products := public.kat_pricing_snapshot(product_ids);
  select coalesce(jsonb_agg(to_jsonb(o) order by o.uid),'[]'::jsonb) into prev_offers
    from public.kat_price_offers o where o.uid=any(offer_ids);
  if jsonb_array_length(prev_products) <> cardinality(product_ids) then raise exception 'KAT_STALE'; end if;
  if undo then
    if prev_products is distinct from prior.after_products or prev_offers is distinct from prior.after_offers
    then raise exception 'KAT_STALE'; end if;
  else
    if exists(
      select 1 from jsonb_array_elements(prices_in || offers_in) x
        join public.products p on p.id=(x->>'id')::uuid
       where p.price is distinct from (x->>'old')::numeric
          or p.price_aed is distinct from (x->>'alt')::numeric
          or p.slug is distinct from (x->>'slug')
    ) then raise exception 'KAT_STALE'; end if;
    if exists(
      select 1 from jsonb_array_elements(prices_in) x
        join public.products p on p.id=(x->>'id')::uuid
       where coalesce(p.price,p.price_aed)=(x->>'price')::numeric
          or greatest(1,public.kat_pricing_pack(p.slug))*(x->>'price')::numeric>9999999
    ) then raise exception 'KAT_INVALID'; end if;
  end if;

  -- Deliberately assign only these two columns. Preserve nulls exactly when reverting.
  if jsonb_array_length(next_prices)>0 then
    update public.products p set price=x.a,price_aed=x.b
      from jsonb_to_recordset(next_prices) as x(id uuid,a numeric,b numeric)
     where p.id=x.id;
    get diagnostics changed = row_count;
    if changed<>jsonb_array_length(next_prices) then raise exception 'KAT_STALE'; end if;
  end if;

  if undo then
    delete from public.kat_price_offers o where o.uid=any(offer_ids)
      and not exists(select 1 from jsonb_array_elements(next_offers) x where (x->>'uid')::uuid=o.uid);
  end if;
  if jsonb_array_length(next_offers)>0 then
    insert into public.kat_price_offers(uid,id,deal,factor,"start","end",branches,services,oil,stopped)
    select x.uid,x.id,x.deal,x.factor,x."start",x."end",x.branches,x.services,x.oil,coalesce(x.stopped,false)
      from jsonb_populate_recordset(null::public.kat_price_offers,next_offers) x
    on conflict (uid) do update set
      id=excluded.id,deal=excluded.deal,factor=excluded.factor,"start"=excluded."start",
      "end"=excluded."end",branches=excluded.branches,services=excluded.services,
      oil=excluded.oil,stopped=excluded.stopped;
  end if;

  -- Validate the entire post-commit picture atomically, including staged price + offer edits.
  time_ms := floor(extract(epoch from clock_timestamp())*1000)::bigint;
  if exists(
    select 1 from public.kat_price_offers o join public.products p on o.id=p.id
    where o.uid=any(offer_ids) and (
      (o.factor=4 and public.kat_pricing_pack(p.slug)<>1)
      or cardinality(o.branches)<>(select count(distinct val) from unnest(o.branches) val)
      or cardinality(o.services)<>(select count(distinct val) from unnest(o.services) val)
    )
  ) then raise exception 'KAT_INVALID'; end if;
  if not undo and exists (
    select 1 from public.kat_price_offers o
     where o.uid=any(offer_ids) and not o.stopped and o."end"<=time_ms
  ) then raise exception 'KAT_EXPIRED'; end if;
  if exists (
    select 1 from public.kat_price_offers o join public.products p on o.id=p.id
     where o.uid=any(offer_ids) and not o.stopped and o."end">time_ms
       and not (o.branches <@ public.kat_pricing_branches(o.id,o.branches,
               o.factor*greatest(1,public.kat_pricing_pack(p.slug))))
  ) then raise exception 'KAT_UNAVAILABLE'; end if;
  if exists (
    select 1 from public.kat_price_offers o join public.products p on o.id=p.id
     where o.id=any(product_ids) and not o.stopped and o."end">time_ms
       and o.deal >= coalesce(p.price,p.price_aed)*o.factor*greatest(1,public.kat_pricing_pack(p.slug))
  ) then raise exception 'KAT_OFFER_PRICE'; end if;
  if exists (
    select 1 from public.kat_price_offers a join public.kat_price_offers b
      on a.id=b.id and a.uid<>b.uid and a.branches && b.branches
     where a.uid=any(offer_ids) and not a.stopped and not b.stopped
       and a."start"<b."end" and b."start"<a."end" and least(a."end",b."end")>time_ms
  ) then raise exception 'KAT_OVERLAP'; end if;

  post_products := public.kat_pricing_snapshot(product_ids);
  select coalesce(jsonb_agg(to_jsonb(o) order by o.uid),'[]'::jsonb) into post_offers
    from public.kat_price_offers o where o.uid=any(offer_ids);
  if post_products=prev_products and post_offers=prev_offers then raise exception 'KAT_INVALID'; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,'old',coalesce((x->>'a')::numeric,(x->>'b')::numeric)*greatest(1,public.kat_pricing_pack(p.slug)),
    'price',coalesce(p.price,p.price_aed)*greatest(1,public.kat_pricing_pack(p.slug))
  ) order by p.id),'[]'::jsonb) into journal_prices
  from jsonb_array_elements(prev_products) x join public.products p on p.id=(x->>'id')::uuid
  where exists(select 1 from jsonb_array_elements(next_prices) n where (n->>'id')::uuid=p.id);
  select coalesce(jsonb_agg(
    case when b.obj is null then a.obj || jsonb_build_object('removed',true)
         when a.obj is null then b.obj
         else b.obj || jsonb_build_object('previous',a.obj) end
  ),'[]'::jsonb) into journal_deals
  from jsonb_array_elements(prev_offers) a(obj) full join jsonb_array_elements(post_offers) b(obj)
    on a.obj->>'uid'=b.obj->>'uid';

  insert into public.kat_price_history(version,at_ms,admin_id,undo_of,prices,deals,
    before_products,after_products,before_offers,after_offers)
  values (current_version+1,time_ms,auth.uid(),case when undo then current_version end,journal_prices,journal_deals,
    prev_products,post_products,prev_offers,post_offers);
  return public.kat_pricing_state();
exception
  when data_exception or check_violation or not_null_violation then raise exception 'KAT_INVALID';
end
$$;

revoke all on function public.kat_pricing_pack(text),public.kat_pricing_branches(uuid,text[],integer),
  public.kat_pricing_snapshot(uuid[]),public.kat_active_offers(text),public.kat_pricing_state(),
  public.kat_pricing_commit(jsonb) from public,anon,authenticated;
grant execute on function public.kat_pricing_state(),public.kat_pricing_commit(jsonb) to authenticated;
grant execute on function public.kat_active_offers(text) to anon,authenticated;

