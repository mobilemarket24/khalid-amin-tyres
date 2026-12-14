-- Website customers are separate from Supabase Auth and the staff console.
create schema kat_members;
revoke all on schema kat_members from public, anon, authenticated;
create table kat_members.customers (
 id uuid primary key default gen_random_uuid(),
 display_name text not null check (char_length(display_name) between 2 and 80),
 contact_phone text not null check (contact_phone ~ '^9715[0-9]{8}$'),
 offers_at timestamptz, created_at timestamptz not null default now(),
 handle text unique not null,
 credential text unique not null check (char_length(credential) between 1 and 1500),
 pubkey text not null, sign_count bigint not null check (sign_count>=0)
);
comment on column kat_members.customers.contact_phone is 'Unverified contact detail. Never use as an identifier or to recover an account.';
create table kat_members.challenges (
 challenge text primary key, purpose text not null check (purpose in ('register','login')),
 handle text, bucket text not null, issued timestamptz not null default now(), used boolean not null default false
);
create index challenge_time on kat_members.challenges(issued);
create table kat_members.sessions (
 digest text primary key check (length(digest)=64),
 customer_id uuid not null references kat_members.customers on delete cascade,
 expires timestamptz not null default (now()+interval '8 hours')
);
create index session_expiry on kat_members.sessions(expires);
create index session_customer on kat_members.sessions(customer_id);
create table kat_members.receipts (
 order_id uuid primary key references public.website_orders(id) on delete cascade,
 customer_id uuid not null references kat_members.customers on delete cascade,
 saved_at timestamptz not null default now(),
 warranty text, months int
);
create index receipts_by_owner on kat_members.receipts(customer_id,saved_at desc);
alter table kat_members.customers enable row level security;
alter table kat_members.challenges enable row level security;
alter table kat_members.sessions enable row level security;
alter table kat_members.receipts enable row level security;
revoke all on all tables in schema kat_members from public,anon,authenticated,service_role;

-- A tightly scoped lookup is needed because service_role cannot read staff orders.
-- Never expose staff fields, other orders for the same phone, or a search by reference.
create function kat_members.run(op text, arg jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 uid uuid;
 result jsonb;
 ticket text:=arg->>'digest';
 n int;
begin
 if current_setting('role',true) is distinct from 'service_role' then
  raise insufficient_privilege;
 end if;
 if op='challenge' then
  delete from kat_members.challenges where issued < now()-interval '4 minutes';
  delete from kat_members.sessions where expires<=now();
  perform pg_advisory_xact_lock(hashtextextended(arg->>'bucket', 88483));
  if (select count(*) from kat_members.challenges where bucket=arg->>'bucket' and issued>=now()-interval '1 minute') >= 18
    or (select count(*) from kat_members.challenges where issued>=now()-interval '1 minute') >= 400 then
    return '{"error":"limit"}';
  end if;
  insert into kat_members.challenges (challenge,purpose,handle,bucket)
   values (arg->>'challenge',arg->>'purpose',arg->>'handle',arg->>'bucket');
  return '{"ok":true}';
 elsif op='consume' then
  update kat_members.challenges set used=true
   where challenge=arg->>'challenge' and purpose=arg->>'purpose' and not used
     and issued>now()-interval '3 minutes'
   returning jsonb_build_object('ok',true,'handle',handle) into result;
  return coalesce(result,'{"error":"expired"}'::jsonb);
 elsif op='key' then
  select jsonb_build_object('key',pubkey,'counter',sign_count,'handle',handle)
    into result from kat_members.customers where credential=arg->>'credential';
  return coalesce(result,'{"error":"unknown"}'::jsonb);
 elsif op='register' then
  insert into kat_members.customers(display_name,contact_phone,offers_at,handle,credential,pubkey,sign_count)
  values (arg->>'name',arg->>'phone',case when (arg->>'offers')::boolean then now() end,
   arg->>'handle',arg->>'credential',arg->>'key',(arg->>'counter')::bigint)
  returning id into uid;
 elsif op='login' then
  update kat_members.customers set sign_count=(arg->>'counter')::bigint
    where credential=arg->>'credential' and sign_count=(arg->>'previous')::bigint
     and (sign_count=0 or (arg->>'counter')::bigint>sign_count)
    returning id into uid;
  if uid is null then return '{"error":"expired"}'; end if;
 elsif op='logout' then
  delete from kat_members.sessions where digest=ticket;
  return '{"ok":true}';
 else
  select customer_id into uid from kat_members.sessions where digest=ticket and expires>now() for share;
  if uid is null then return '{"error":"session"}'; end if;
  if op in ('save','orders','offers') and uid::text is distinct from arg->>'account' then return '{"error":"session"}'; end if;
  if op='save' then
   -- The server derives this ID from a separate 256-bit checkout secret, never a supplied order ID.
   insert into kat_members.receipts(order_id,customer_id,warranty,months)
    select o.id,uid, nullif(trim(p.warranty_text),''),p.warranty_months
    from public.website_orders o left join public.products p on p.id=o.product_id
    join kat_members.customers c on c.id=uid and c.contact_phone=o.phone
    where o.id=(arg->>'order')::uuid and o.created_at>now()-interval '1 hour'
    on conflict (order_id) do nothing;
   if not exists(select 1 from kat_members.receipts where customer_id=uid and order_id=(arg->>'order')::uuid)
     then return '{"error":"not_saved"}'; end if;
   return '{"ok":true}';
  elsif op='orders' then
   n:=greatest(0,least(100000,coalesce((arg->>'offset')::int,0)));
   select jsonb_build_object('orders',coalesce(jsonb_agg(row_to_json(x) order by x.created_at desc,x.ref desc),'[]'::jsonb)) into result
   from (
    select o.ref,o.created_at,o.status,o.branch_id,o.product_snapshot->>'title' as product,
     o.units,o.unit_aed,o.total_aed,o.customer_name,o.fitting_request,r.warranty,r.months
    from kat_members.receipts r join public.website_orders o on o.id=r.order_id
    where r.customer_id=uid order by o.created_at desc,o.ref desc limit 11 offset n
   ) x;
   return result;
  elsif op='offers' then
   update kat_members.customers set offers_at=case when (arg->>'offers')::boolean then coalesce(offers_at,now()) end where id=uid;
  elsif op<>'me' then raise invalid_parameter_value; end if;
 end if;
 if op in ('register','login') then
  delete from kat_members.sessions where digest=arg->>'prior';
  insert into kat_members.sessions(digest,customer_id) values (ticket,uid);
 end if;
 select jsonb_build_object('id',id,'name',display_name,'phone',contact_phone,'offers',offers_at is not null)
  into result from kat_members.customers where id=uid;
 return result;
end $$;
create function public.kat_account_api(op text,arg jsonb) returns jsonb
 language sql security invoker set search_path='' as $$select kat_members.run(op,arg)$$;
revoke all on function kat_members.run(text,jsonb),public.kat_account_api(text,jsonb) from public,anon,authenticated;
grant usage on schema kat_members to service_role;
grant execute on function kat_members.run(text,jsonb),public.kat_account_api(text,jsonb) to service_role;
