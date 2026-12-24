-- Require the reviewed front/rear products and current retail prices.
do $check$
begin
  perform p.id from public.products p
    where p.slug in ('pirelli-p-zero-pz4-285-35zr23-107y-xl-l-2026','pirelli-p-zero-pz4-325-30zr23-109y-xl-l-2026')
    order by p.id for update;
  if (select count(*) from public.products p
    where (p.slug,p.sku,coalesce(p.price,p.price_aed)) in (
      ('pirelli-p-zero-pz4-285-35zr23-107y-xl-l-2026','KAT-PIR-30569-26',3300),
      ('pirelli-p-zero-pz4-325-30zr23-109y-xl-l-2026','KAT-PIR-30570-26',3800))
      and p.status='active' and p.price_visible and p.manufacture_year=2026) <> 2 then
    raise exception 'Review the 2026 PZ4 L prices or production years before listing the kit';
  end if;
  if exists (select 1 from public.products where slug='pirelli-p-zero-pz4-l-lamborghini-urus-23-inch-set-2026' or sku='KAT-URUS-PZ4L-23-2026-SET4') then
    raise exception '2026 kit already exists';
  end if;
end
$check$;

insert into public.products (faq, sku, slug, tags, model, price, title, season, status, brand_id, featured, run_flat, price_aed, seo_title, tire_year, sort_order, description, product_type, size_display, tire_pattern, vehicle_type, price_visible, suitable_cars, warranty_text, search_keywords, warranty_months, manufacture_year, meta_description, whatsapp_message, short_description, tire_rim_diameter)
select faq, sku, slug, tags, model, price, title, season, status, brand_id, featured, run_flat, price_aed, seo_title, tire_year, sort_order, description, product_type, size_display, tire_pattern, vehicle_type, price_visible, suitable_cars, warranty_text, search_keywords, warranty_months, manufacture_year, meta_description, whatsapp_message, short_description, tire_rim_diameter
from jsonb_populate_record(null::public.products, $kit${
  "faq": [
    {
      "answer": "One set contains two 285/35ZR23 (107Y) XL front tyres and two 325/30ZR23 (109Y) XL rear tyres. All four are 2026 Pirelli P ZERO PZ4 tyres with the L marking and a two-year warranty.",
      "question": "What does one Lamborghini Urus set include?"
    },
    {
      "answer": "No. Pirelli advises against interchanging Urus and Urus SE tyres. Check the model, axle sizes and manufacturer markings before ordering.",
      "question": "Will these 23-inch tyres fit the Urus SE?"
    },
    {
      "answer": "Choose Al Quoz 1 in Dubai or Industrial Area 4 in Sharjah. In-branch fitting and wheel balancing are included in the set price. The branch confirms the appointment.",
      "question": "Where can I book fitting in the UAE?"
    }
  ],
  "sku": "KAT-URUS-PZ4L-23-2026-SET4",
  "slug": "pirelli-p-zero-pz4-l-lamborghini-urus-23-inch-set-2026",
  "tags": [
    "Pirelli",
    "P ZERO PZ4",
    "Lamborghini Urus",
    "staggered-set",
    "285/35R23",
    "325/30R23",
    "L",
    "2026",
    "XL"
  ],
  "model": "P ZERO PZ4 L · Urus",
  "price": 14200,
  "title": "Pirelli P ZERO PZ4 L 23-inch set for Lamborghini Urus | 2 front + 2 rear | 2026",
  "season": "Summer",
  "status": "active",
  "brand_id": "34974e6e-36f5-4208-9f9a-6804b1b31291",
  "featured": false,
  "run_flat": false,
  "price_aed": 14200,
  "seo_title": "2026 Pirelli P ZERO PZ4 L 23″ Urus Set | Dubai & Sharjah",
  "tire_year": "2026",
  "sort_order": 4,
  "description": "This set contains four Pirelli P ZERO PZ4 (L) tyres made in 2026. The two front tyres are 285/35ZR23 (107Y) XL and the two rear tyres are 325/30ZR23 (109Y) XL. The production year refers to the tyres. Check both axle sizes and the L marking against the vehicle placard before ordering. This set excludes the Urus SE.\n\nSelect one set for a single vehicle. For one tyre or an axle pair, choose the front or rear listing for 2026. Dubai and Sharjah confirm fitting times separately.",
  "product_type": "tyre",
  "size_display": "285/35R23 + 325/30R23",
  "tire_pattern": "P ZERO PZ4 (L)",
  "vehicle_type": "SUV",
  "price_visible": true,
  "suitable_cars": [
    "Lamborghini Urus (23-inch L fitment, excludes Urus SE)"
  ],
  "warranty_text": "2-Year Warranty",
  "search_keywords": [
    "Pirelli P ZERO PZ4 (L)",
    "Lamborghini Urus tyres",
    "Pirelli Urus 23",
    "285/35R23",
    "285/35ZR23",
    "285/35/23",
    "2853523",
    "107Y XL",
    "285/35ZR23 (107Y) XL",
    "Urus front tyre",
    "إطارات لامبورغيني أوروس",
    "بيريللي بي زيرو",
    "325/30R23",
    "325/30ZR23",
    "325/30/23",
    "3253023",
    "109Y XL",
    "325/30ZR23 (109Y) XL",
    "Urus rear tyre",
    "Lamborghini Urus 23-inch staggered set",
    "Pirelli PZ4 set Dubai",
    "Pirelli Urus Sharjah",
    "طقم إطارات لامبورغيني أوروس 23"
  ],
  "warranty_months": 24,
  "manufacture_year": 2026,
  "meta_description": "2026 Pirelli P ZERO PZ4 L tyres for the Lamborghini Urus. Two 285/35R23 front and two 325/30R23 rear tyres, fitted and balanced in Dubai or Sharjah.",
  "whatsapp_message": "Please confirm one 2026 Pirelli P ZERO PZ4 L set for my Lamborghini Urus. I need 2 × 285/35ZR23 (107Y) XL front and 2 × 325/30ZR23 (109Y) XL rear tyres, all made in 2026.",
  "short_description": "One 2026 set for the Lamborghini Urus with 23-inch wheels. Two 285/35ZR23 front tyres and two 325/30ZR23 rear tyres, all with the L marking. Excludes Urus SE.",
  "tire_rim_diameter": 23
}$kit$::jsonb);

insert into public.product_images(product_id, image_url, alt_text, sort_order, is_primary)
select p.id, i.image_url, i.alt_text, i.sort_order, i.is_primary
from public.products p cross join jsonb_to_recordset($images$[
  {
    "sort_order": 0,
    "is_primary": true,
    "image_url": "/images/tyres/pirelli-p-zero-pz4.webp",
    "alt_text": "2026 Pirelli P ZERO PZ4 L 23-inch Urus front and rear set"
  },
  {
    "sort_order": 1,
    "is_primary": false,
    "image_url": "/images/tyres/pirelli-p-zero-pz4-tread.webp",
    "alt_text": "2026 Pirelli P ZERO PZ4 L 23-inch Urus front and rear set tread"
  }
]$images$::jsonb)
  as i(image_url text, alt_text text, sort_order integer, is_primary boolean)
where p.slug='pirelli-p-zero-pz4-l-lamborghini-urus-23-inch-set-2026';

-- Website stock is paired across the two branches. Each branch needs its
-- own 2 fronts + 2 rears from 2026; no physical tyres are added or removed.
insert into public.product_branch_availability(product_id,branch_id,quantity,availability_status)
select k.id,b.branch_id, min(a.quantity)/2, 'in_stock'
from public.products k
cross join (values ('dubai'),('sharjah')) b(branch_id)
join public.product_branch_availability a on a.branch_id=b.branch_id
join public.products p on p.id=a.product_id
where k.slug='pirelli-p-zero-pz4-l-lamborghini-urus-23-inch-set-2026'
 and p.slug in ('pirelli-p-zero-pz4-285-35zr23-107y-xl-l-2026','pirelli-p-zero-pz4-325-30zr23-109y-xl-l-2026')
 and p.manufacture_year=2026 and p.status='active'
 and a.availability_status in ('in_stock','limited') and a.quantity>=2
group by k.id,b.branch_id
having count(distinct p.id)=2;
do $check$
begin
  if (select count(*) from public.product_branch_availability a join public.products p on a.product_id=p.id
      where p.slug='pirelli-p-zero-pz4-l-lamborghini-urus-23-inch-set-2026' and a.branch_id in ('sharjah','dubai') and a.quantity>=1)<>2 then
    raise exception 'Not enough verified axle inventory for the 2026 set';
  end if;
end
$check$;

CREATE OR REPLACE FUNCTION public.kat_pricing_pack(product_slug text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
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
      'pirelli-p-zero-pz4-l-lamborghini-urus-23-inch-set-2025',
      'pirelli-p-zero-pz4-l-lamborghini-urus-23-inch-set-2026'
    ) then 0
    else 1
  end
$function$;

CREATE OR REPLACE FUNCTION public.sync_urus_pz4_set_stock_2026()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  kit_id uuid;
begin
  select id into kit_id from public.products where slug='pirelli-p-zero-pz4-l-lamborghini-urus-23-inch-set-2026';
  if kit_id is null then return null; end if;
  -- Lock the derived rows in a stable order, then read the current axle quantities.
  perform 1 from public.product_branch_availability where product_id=kit_id
    and branch_id in ('sharjah','dubai') order by branch_id for update;
  with counts as (
    select a.branch_id, case when count(distinct p.slug)=2 then min(a.quantity)/2 else 0 end as available
    from public.product_branch_availability a
    join public.products p on p.id=a.product_id
    where p.slug in ('pirelli-p-zero-pz4-285-35zr23-107y-xl-l-2026','pirelli-p-zero-pz4-325-30zr23-109y-xl-l-2026') and p.status='active' and p.manufacture_year=2026
      and a.availability_status in ('in_stock','limited') and a.quantity>=2
      and a.branch_id in ('dubai','sharjah')
    group by a.branch_id
  ), desired as (
    select b.city,coalesce(c.available,0) as qty,
      case when c.available>0 then 'in_stock' else 'out_of_stock' end as state
    from (values ('dubai'),('sharjah')) b(city) left join counts c on c.branch_id=b.city
  )
  update public.product_branch_availability a
  set quantity=d.qty, availability_status=d.state
  from desired d where a.product_id=kit_id and a.branch_id=d.city
    and (a.quantity,a.availability_status) is distinct from (d.qty,d.state);
  return null;
end
$function$;

-- Resolve the two component IDs in the target catalogue at installation.
do $install$
declare f uuid; r uuid;
begin
 select id into strict f from public.products where slug='pirelli-p-zero-pz4-285-35zr23-107y-xl-l-2026';
 select id into strict r from public.products where slug='pirelli-p-zero-pz4-325-30zr23-109y-xl-l-2026';
 execute format('create trigger urus_pz4_26_status after update of status,manufacture_year,slug on public.products
   for each row when (new.id in (%L,%L)) execute function public.sync_urus_pz4_set_stock_2026()',f,r);
 execute format('create trigger urus_pz4_26_availability after insert or update of quantity,availability_status,product_id,branch_id on public.product_branch_availability
   for each row when (new.product_id in (%L,%L)) execute function public.sync_urus_pz4_set_stock_2026()',f,r);
 execute format('create trigger urus_pz4_26_removal after delete or update of product_id on public.product_branch_availability
   for each row when (old.product_id in (%L,%L)) execute function public.sync_urus_pz4_set_stock_2026()',f,r);
end
$install$;
