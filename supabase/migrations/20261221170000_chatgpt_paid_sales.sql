-- A checkout may opt into measurement independently of WhatsApp contact.
-- No order triggers or historical backfill. Measurement cannot delay payment.
create schema kat_ads_private;
revoke all on schema kat_ads_private from public, anon, authenticated, service_role;

-- No attribution is collected before an administrator selects the public
-- Pixel ID. This singleton contains no API keys or personal information.
create table kat_ads_private.config (
  id boolean primary key default true check (id),
  pixel_id text check (pixel_id ~ '^[A-Za-z0-9_-]{6,128}$'),
  paid_enabled boolean not null default false
);
alter table kat_ads_private.config enable row level security;
revoke all on kat_ads_private.config from public, anon, authenticated, service_role;
insert into kat_ads_private.config (id) values (true);

create function public.kat_ads_config() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('pixel', pixel_id, 'paid', paid_enabled)
  from kat_ads_private.config where id and pixel_id is not null
$$;
revoke all on function public.kat_ads_config() from public, anon, authenticated, service_role;
grant execute on function public.kat_ads_config() to anon, authenticated;

create table kat_ads_private.sales (
  order_id uuid primary key,
  event_id uuid not null unique default gen_random_uuid(),
  consented_at timestamptz not null default statement_timestamp(),
  revoke_hash bytea,
  path text,
  oppref text,
  obref text,
  attempts integer not null default 0,
  lease_id uuid,
  next_attempt_at timestamptz not null default statement_timestamp(),
  outcome text check (outcome in ('sent', 'invalid', 'revoked'))
);
alter table kat_ads_private.sales enable row level security;
revoke all on kat_ads_private.sales from public, anon, authenticated, service_role;
create index sales_revoke_idx on kat_ads_private.sales (revoke_hash) where outcome is null;
create index sales_due_idx on kat_ads_private.sales (next_attempt_at) where outcome is null;

-- The public WEB reference is not evidence of a checkout. Match the random
-- preimage from prepareReceipt() and never persist it. Return no order details.
create function public.kat_ads_bind_order(
  p_proof text, p_oppref text, p_obref text, p_revoke text, p_path text
) returns void language plpgsql security definer set search_path = ''
as $$
declare
  h text;
  checkout uuid;
begin
  if p_proof is null or p_proof !~ '^[0-9a-f]{64}$'
    or p_revoke is null or p_revoke !~ '^[0-9a-f]{64}$' or p_revoke = p_proof
    or p_path is null or octet_length(p_path) > 512
    or p_path !~ '^(/ar)?/(products|offers)/[a-z0-9][a-z0-9-]*/?$'
    or octet_length(p_oppref) > 2048 or p_oppref ~ '[^A-Za-z0-9._~+%:/=-]'
    or octet_length(p_obref) > 512 or p_obref ~ '[^A-Za-z0-9._~+%:/=-]'
  then return; end if;
  if not exists (select 1 from kat_ads_private.config where id and pixel_id is not null and paid_enabled)
    then return; end if;
  h := encode(sha256(convert_to('KAT:receipt:v1:' || p_proof, 'UTF8')), 'hex');
  checkout := (substr(h,1,12) || '4' || substr(h,14,3) || '8' || substr(h,18,15))::uuid;

  insert into kat_ads_private.sales (order_id, revoke_hash, path, oppref, obref)
  select o.id, sha256(convert_to(p_revoke, 'UTF8')), p_path,
         nullif(p_oppref, ''), nullif(p_obref, '')
  from public.website_orders o
  left join public.products p on p.id = o.product_id
  where o.id = checkout and o.status = 'unpaid' and o.paid_at is null
    and o.created_at between statement_timestamp() - interval '10 minutes' and statement_timestamp()
    and o.branch_id in ('sharjah', 'dubai') and o.language in ('ar', 'en')
    and rtrim(p_path, '/') = (case when o.language = 'ar' then '/ar' else '' end) ||
      case when o.product_snapshot->>'campaign' is not null
           then '/offers/' || (o.product_snapshot->>'campaign')
           else '/products/' || coalesce(o.product_snapshot->>'slug', p.slug) end
  on conflict (order_id) do nothing;
end;
$$;

-- A revoked row is a tombstone, preventing a delayed duplicate bind.
create function public.kat_ads_revoke(p_revoke text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if p_revoke is null or p_revoke !~ '^[0-9a-f]{64}$' then return; end if;
  update kat_ads_private.sales set outcome='revoked', lease_id=null,
    revoke_hash=null, path=null, oppref=null, obref=null
  where outcome is null and revoke_hash = sha256(convert_to(p_revoke, 'UTF8'));
end;
$$;

-- The worker only sees the paid value, time and consented attribution.
-- An expired lease can be reclaimed with the same opaque event ID.
create function public.kat_ads_claim()
returns table (event_id uuid, paid_ms bigint, amount_fils bigint, path text,
               oppref text, obref text, lease_id uuid)
language plpgsql security definer set search_path = ''
as $$
begin
  delete from kat_ads_private.sales s
  where s.consented_at <= statement_timestamp() - interval '30 days'
     or (s.outcome is null and not exists (
       select 1 from public.website_orders o where o.id=s.order_id
       and (o.status='unpaid' or (o.status='paid'
            and o.paid_at > statement_timestamp() - interval '7 days'))
     ));

  return query
  with due as (
    select s.order_id, o.paid_at, o.total_aed
    from kat_ads_private.sales s join public.website_orders o on o.id=s.order_id
    where s.outcome is null and s.next_attempt_at <= statement_timestamp()
      and o.status='paid' and o.paid_at between s.consented_at and statement_timestamp()
      and o.paid_at > statement_timestamp() - interval '7 days'
      and o.total_aed > 0 and o.total_aed < 10000000000
    order by o.paid_at, s.order_id limit 10 for update of s skip locked
  )
  update kat_ads_private.sales s
  set attempts=s.attempts+1, lease_id=gen_random_uuid(),
      next_attempt_at=statement_timestamp() + interval '5 minutes'
  from due d where d.order_id=s.order_id
  returning s.event_id, floor(extract(epoch from d.paid_at)*1000)::bigint,
    round(d.total_aed*100)::bigint, s.path, s.oppref, s.obref, s.lease_id;
end;
$$;

create function public.kat_ads_finish(p_event_id uuid, p_lease_id uuid, p_result text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if p_result = 'retry' then
    update kat_ads_private.sales set lease_id=null,
      next_attempt_at=statement_timestamp() +
        least(60, 5 << least(4, attempts-1)) * interval '1 minute'
    where event_id=p_event_id and lease_id=p_lease_id and outcome is null;
  elsif p_result in ('sent','invalid') then
    update kat_ads_private.sales set outcome=p_result, lease_id=null,
      revoke_hash=null, path=null, oppref=null, obref=null
    where event_id=p_event_id and lease_id=p_lease_id and outcome is null;
  else
    raise exception using errcode='22023', message='invalid_result';
  end if;
end;
$$;

revoke all on function public.kat_ads_bind_order(text,text,text,text,text),
  public.kat_ads_revoke(text), public.kat_ads_claim(), public.kat_ads_finish(uuid,uuid,text)
  from public, anon, authenticated, service_role;
grant execute on function public.kat_ads_bind_order(text,text,text,text,text),
  public.kat_ads_revoke(text) to anon, authenticated;
grant execute on function public.kat_ads_claim(), public.kat_ads_finish(uuid,uuid,text)
  to service_role;
