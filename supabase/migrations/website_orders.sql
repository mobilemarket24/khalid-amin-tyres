-- Staging only. Configure explicit payment reviewers before public enablement.
begin;
create table public.website_order_reviewers (
  user_id uuid primary key references auth.users(id)
);
create table public.website_orders (
  id uuid primary key,
  ref text unique not null,
  created_at timestamptz not null default now(),
  branch_id text not null references public.branches(id),
  product_id uuid not null references public.products(id) on delete restrict,
  product_snapshot jsonb not null,
  customer_name text not null,
  phone text not null,
  language text not null check (language in ('en','ar')),
  contact_consent_at timestamptz not null default now(),
  units integer not null check (units between 1 and 16),
  unit_aed numeric(12,2) not null check (unit_aed>0),
  total_aed numeric(12,2) generated always as (units*unit_aed) stored,
  status text not null default 'unpaid' check(status in ('unpaid','paid','cancelled')),
  payment_method text,
  payment_ref text,
  paid_at timestamptz,
  paid_by uuid,
  daftra_invoice_number text,
  daftra_recorded_at timestamptz,
  daftra_recorded_by uuid,
  check ((status='paid') = (paid_at is not null and paid_by is not null and payment_ref is not null and payment_method is not null)),
  check (daftra_invoice_number is null or (status='paid' and daftra_recorded_at is not null and daftra_recorded_by is not null)),
  unique(payment_method,payment_ref),
  unique(branch_id,daftra_invoice_number)
);
create index website_orders_created_idx on public.website_orders(created_at desc);
create index website_orders_phone_window_idx on public.website_orders(phone,created_at desc);
alter table public.website_orders enable row level security;
alter table public.website_order_reviewers enable row level security;
revoke all on public.website_orders,public.website_order_reviewers from public,anon,authenticated;
grant select on public.website_orders to authenticated;
create policy website_orders_admin_read on public.website_orders for select to authenticated using(public.is_admin());

create function public.website_submit_order(p_id uuid,p_slug text,p_branch text,p_units integer,p_name text,p_phone text,p_language text,p_contact boolean,p_expected_total numeric)
returns text language plpgsql security definer set search_path='' as $$
declare
 item record;
 ref_no text;
 name_clean text:=trim(p_name);
 priced numeric(12,2);
 existing public.website_orders%rowtype;
begin
 if p_id is null or p_slug is null or length(p_slug)>160 or p_branch is null or p_branch not in ('dubai','sharjah')
 or p_units is null or p_units not in (1,2,4,8,12,16) or p_expected_total is null or p_expected_total<=0
 or p_contact is not true or p_language is null or p_language not in ('en','ar')
 or name_clean is null or length(name_clean) not between 2 and 80 or name_clean ~ '[[:cntrl:]<>]'
 or p_phone is null or p_phone !~ '^9715[0-9]{8}$'
 then raise exception using errcode='22023',message='invalid_order'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_phone, 51));
 select * into existing from public.website_orders where id=p_id;
 if found then
   if existing.phone=p_phone and existing.customer_name=name_clean and existing.language=p_language
     and existing.branch_id=p_branch and existing.units=p_units and existing.total_aed=p_expected_total
     and existing.product_snapshot->>'slug'=p_slug then return existing.ref; end if;
   raise exception using errcode='22023',message='duplicate_order';
 end if;
 if (select count(*) from public.website_orders where phone=p_phone and created_at>now()-interval '15 minutes')>=6 then
   raise exception using errcode='22023',message='too_many_orders';
 end if;
 select p.id,p.title,p.slug,p.sku,p.size_display,p.product_type,p.manufacture_year,p.tire_year,
  coalesce(p.price,p.price_aed) as raw_price,a.quantity
 into item
 from public.products p
 join public.product_branch_availability a on a.product_id=p.id and a.branch_id=p_branch
 join public.branches b on b.id=a.branch_id and b.is_active
 where p.slug=p_slug and p.status='active' and p.product_type in ('tyre','rim')
   and p.price_visible is distinct from false and coalesce(p.price,p.price_aed)>0
   and a.availability_status in ('in_stock','limited');
 if not found or (item.quantity is not null and item.quantity<p_units) then
  raise exception using errcode='22023',message='item_unavailable';
 end if;
 if item.slug in ('silver-1063-17x8-5-6x139-7-et0','titania-5643-pm2-nut-17x8-5-6x135-et0','titania-5643-xtreme-17x9-6x135-et0','titania-tba-pm2-17x9-5-5x127-et-38','7seven-1742-17x9-5x127-et0-matte-black','titania-ff2131-u4b-17x9-5-5x127-et-12','method-1056-silver-17x8-5-5x127-et0')
   and p_units%4<>0 then raise exception using errcode='22023',message='invalid_quantity'; end if;
 priced:=round(item.raw_price::numeric,2);
 if p_expected_total<>priced*p_units then raise exception using errcode='22023',message='price_changed'; end if;
 ref_no:='WEB-'||upper(replace(p_id::text,'-',''));
 insert into public.website_orders(id,ref,branch_id,product_id,product_snapshot,customer_name,phone,language,units,unit_aed)
 values(p_id,ref_no,p_branch,item.id,jsonb_build_object('title',item.title,'slug',item.slug,'sku',item.sku,'size',item.size_display,'year',coalesce(item.manufacture_year::text,item.tire_year)),name_clean,p_phone,p_language,p_units,priced)
 on conflict(id) do nothing;
 if not found then raise exception using errcode='22023',message='retry_order'; end if;
 return ref_no;
end $$;

create function public.website_can_review_orders() returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce(public.is_admin(),false) and exists(select 1 from public.website_order_reviewers where user_id=auth.uid())
$$;

create function public.website_confirm_payment(p_id uuid,p_method text,p_reference text,p_amount numeric)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not public.website_can_review_orders() then raise exception using errcode='42501',message='reviewer_required'; end if;
 if p_method is null or p_method not in ('geidea','bank','cash','card') or p_reference is null 
   or trim(p_reference) !~ '^[A-Za-z0-9][A-Za-z0-9._/-]{3,79}$' or p_amount is null or p_amount<=0
 then raise exception using errcode='22023',message='invalid_payment'; end if;
 update public.website_orders set status='paid',payment_method=p_method,payment_ref=upper(trim(p_reference)),paid_at=now(),paid_by=auth.uid()
 where id=p_id and status='unpaid' and total_aed=p_amount;
 if not found then raise exception using errcode='22023',message='payment_not_applied'; end if;
 return true;
end $$;

create function public.website_record_daftra(p_id uuid,p_number text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not public.website_can_review_orders() then raise exception using errcode='42501',message='reviewer_required'; end if;
 if p_number is null or trim(p_number) !~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,79}$' then raise exception using errcode='22023',message='invalid_invoice'; end if;
 update public.website_orders set daftra_invoice_number=upper(trim(p_number)),daftra_recorded_at=now(),daftra_recorded_by=auth.uid()
 where id=p_id and status='paid' and daftra_invoice_number is null;
 if not found then raise exception using errcode='22023',message='invoice_not_applied'; end if;
 return true;
end $$;

revoke all on function public.website_submit_order(uuid,text,text,integer,text,text,text,boolean,numeric) from public,anon,authenticated;
grant execute on function public.website_submit_order(uuid,text,text,integer,text,text,text,boolean,numeric) to anon,authenticated;
revoke all on function public.website_can_review_orders(),public.website_confirm_payment(uuid,text,text,numeric),public.website_record_daftra(uuid,text) from public,anon,authenticated;
grant execute on function public.website_can_review_orders(),public.website_confirm_payment(uuid,text,text,numeric),public.website_record_daftra(uuid,text) to authenticated;
commit;
