-- Requires website_orders.sql and website_customers.sql. No direct access to kat_members.
create schema kat_staff;
revoke all on schema kat_staff from public, anon, authenticated, service_role;
grant usage on schema kat_staff to authenticated;

create function kat_staff.customer_directory(p_query text, p_branch text, p_offers text, p_page integer)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  term text := lower(btrim(coalesce(p_query, '')));
  digits text;
  result jsonb;
begin
  if caller is null or public.website_can_review_orders() is not true or not exists (
    select 1 from public.admin_users a
    where a.user_id = caller and a.is_active is true and a.role = 'owner'
  ) then
    raise exception using errcode = '42501', message = 'Owner access required';
  end if;
  if p_page is null or p_page < 0 or p_branch is null or p_branch not in ('all','dubai','sharjah','none')
     or p_offers is null or p_offers not in ('all','yes','no') or char_length(term) > 80 then
    raise invalid_parameter_value;
  end if;

  term := translate(term, '۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩', '01234567890123456789');
  if term ~ '^[+()0-9 .-]+$' then
    digits := nullif(regexp_replace(term, '[^0-9]', '', 'g'), '');
    digits := regexp_replace(regexp_replace(digits, '^00971', '971'), '^05', '9715');
  end if;

  with matches as (
    select c.id, c.display_name, c.contact_phone, c.created_at, c.offers_at is not null as opted_in
    from kat_members.customers c
    where (term = '' or strpos(lower(c.display_name), term) > 0 or strpos(c.contact_phone, digits) > 0)
      and (p_offers = 'all' or (c.offers_at is not null) = (p_offers = 'yes'))
  ), linked as (
    -- A contact number may be shared or unverified. Only saved receipts identify an account.
    select r.customer_id, o.branch_id, o.status, o.total_aed, o.created_at, o.ref,
      o.product_snapshot->>'title' as product, o.units
    from kat_members.receipts r
    join matches c on c.id = r.customer_id
    join public.website_orders o on o.id = r.order_id
    where p_branch in ('all','none') or o.branch_id = p_branch
  ), amounts as (
    select customer_id, count(*) as orders,
      count(*) filter (where branch_id = 'dubai') as dubai,
      count(*) filter (where branch_id = 'sharjah') as sharjah,
      count(*) filter (where status = 'paid') as paid,
      sum(total_aed) filter (where status = 'paid') as paid_aed
    from linked group by customer_id
  ), filtered as (
    select m.*, coalesce(a.orders,0) as orders, coalesce(a.dubai,0) as dubai,
      coalesce(a.sharjah,0) as sharjah, coalesce(a.paid,0) as paid, coalesce(a.paid_aed,0) as paid_aed
    from matches m left join amounts a on a.customer_id = m.id
    where p_branch = 'all' or (p_branch = 'none') = (a.customer_id is null)
  ), batch as (
    select * from filtered order by created_at desc, id desc limit 25 offset (p_page::bigint * 25)
  ), recent as (
    select distinct on (l.customer_id) l.customer_id, l.branch_id, l.ref, l.status, l.created_at,
           l.product, l.units, l.total_aed
    from linked l join batch b on b.id = l.customer_id
    order by l.customer_id, l.created_at desc, l.ref desc
  )
  select jsonb_build_object(
    'total', count(*), 'opted_in', count(*) filter (where opted_in),
    'paid', coalesce(sum(paid),0), 'paid_aed', coalesce(sum(paid_aed),0),
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', b.display_name, 'phone', b.contact_phone, 'joined', b.created_at, 'opted_in', b.opted_in,
        'orders', b.orders, 'dubai', b.dubai, 'sharjah', b.sharjah, 'paid', b.paid, 'paid_aed', b.paid_aed,
        'latest', case when r.customer_id is not null then jsonb_build_object(
          'branch', r.branch_id, 'ref', r.ref, 'status', r.status, 'date', r.created_at,
          'product', r.product, 'units', r.units, 'total', r.total_aed
        ) end
      ) order by b.created_at desc, b.id desc)
      from batch b left join recent r on r.customer_id = b.id
    ), '[]'::jsonb)
  ) into result from filtered;
  return result;
end;
$$;
revoke all on function kat_staff.customer_directory(text,text,text,integer) from public,anon,authenticated,service_role;
grant execute on function kat_staff.customer_directory(text,text,text,integer) to authenticated;

create function public.website_admin_customers(p_query text, p_branch text, p_offers text, p_page integer)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select kat_staff.customer_directory(p_query, p_branch, p_offers, p_page)
$$;
revoke all on function public.website_admin_customers(text,text,text,integer) from public,anon,authenticated,service_role;
grant execute on function public.website_admin_customers(text,text,text,integer) to authenticated;
