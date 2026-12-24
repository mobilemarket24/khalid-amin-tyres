-- The four reviewed combinations are separate SKUs. A unit is two tyres on
-- each axle. Existing singles, other kits and branch records remain untouched.
-- Keep the same price-manager unit as the other staggered kits.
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
      'pirelli-p-zero-pz4-l-lamborghini-urus-23-inch-set-2026',
      'pirelli-p-zero-pz4-bmw-star-275-35r22-315-30r22-set-2025',
      'pirelli-p-zero-pz4-bmw-star-hl275-35r23-hl315-30r23-set-2026',
      'continental-ecocontact-6-q-mo-gls-285-40r23-325-35r23-set-2026',
      'pirelli-p-zero-porsche-n0-285-35r22-315-30r22-set-2025'
    ) then 0
    else 1
  end
$function$;

-- TG_ARGV holds the kit slug, both component slugs and the production year.
-- Never infer the rear SKU from the dimensions alone (315/30R22 is shared).
create or replace function public.kat_sync_matched_stock_v1()
returns trigger language plpgsql set search_path to '' as $fn$
declare
  kit_id uuid;
  yr integer := tg_argv[3]::integer;
begin
  select id into kit_id from public.products
    where slug=tg_argv[0] for update;
  if not found then return null; end if;

  with pairs as (
    select a.branch_id, case
      when count(*)<>2 or min(a.quantity)<2 then 0
      when count(a.quantity)<>2 then null
      else min(a.quantity)/2 end as qty
    from public.products p
    join public.product_branch_availability a on a.product_id=p.id
    where p.slug in (tg_argv[1],tg_argv[2])
      and p.manufacture_year=yr and p.status='active'
      and a.availability_status in ('in_stock','limited')
      and a.branch_id in ('sharjah','dubai')
    group by a.branch_id
  ), desired as (
    select b.city, case when p.branch_id is null then 0 else p.qty end as qty
    from (values ('sharjah'),('dubai')) b(city)
    left join pairs p on p.branch_id=b.city
  )
  insert into public.product_branch_availability as a
    (product_id,branch_id,quantity,availability_status)
    select kit_id,city,qty,case when qty=0 then 'out_of_stock' else 'in_stock' end
    from desired order by city
    on conflict(product_id,branch_id) do update
      set quantity=excluded.quantity, availability_status=excluded.availability_status
    where (a.quantity,a.availability_status) is distinct from
          (excluded.quantity,excluded.availability_status);
  return null;
end
$fn$;
revoke all on function public.kat_sync_matched_stock_v1() from public;

-- Check the prices actually used at checkout, not an obsolete secondary field.
-- Install scoped triggers before the initial insert to use one stock calculation.
do $install$
declare
  k record;
  f uuid;
  r uuid;
  callback text;
begin
  for k in select * from (values
    ('pirelli-p-zero-pz4-bmw-star-275-35r22-315-30r22-set-2025', 'KAT-BMW-PZ4-22-2025-SET4', 2025, 'pirelli-p-zero-pz4-275-35r22-104y-bmw-star-2025', 'pirelli-p-zero-pz4-315-30r22-107y-bmw-star-2025', 'KAT-PIR-PZ4-27535R22-STAR-2025', 'KAT-PIR-PZ4-31530R22-STAR-2025', 1475, 1500, 5950),
    ('pirelli-p-zero-pz4-bmw-star-hl275-35r23-hl315-30r23-set-2026', 'KAT-BMW-PZ4HL-23-2026-SET4', 2026, 'pirelli-p-zero-pz4-hl275-35r23-108y-xl-bmw-star-2026', 'pirelli-p-zero-pz4-hl315-30r23-111y-xl-bmw-star-2026', 'KAT-PIR-39542-26', 'KAT-PIR-39543-26', 2675, 2990, 11330),
    ('continental-ecocontact-6-q-mo-gls-285-40r23-325-35r23-set-2026', 'KAT-GLS-EC6Q-23-2026-SET4', 2026, 'continental-ecocontact-6-q-285-40r23-107y-mo-contisilent-fr-2026', 'continental-ecocontact-6-q-325-35r23-111y-mo-contisilent-fr-2026', 'KAT-CT-0313469-26', 'KAT-CT-0313496-26', 3250, 3300, 13100),
    ('pirelli-p-zero-porsche-n0-285-35r22-315-30r22-set-2025', 'KAT-POR-N0-22-2025-SET4', 2025, 'pirelli-p-zero-285-35r22-106y-xl-porsche-n0-2025', 'pirelli-p-zero-c1-315-30r22-107y-porsche-n0-2025', 'KAT-PIR-PZERO-28535R22-N0-2025', 'KAT-PIR-PZC1-31530R22-N0-2025', 1300, 1300, 5200)
  ) v(kit,sku,yr,front_slug,rear_slug,front_sku,rear_sku,front_price,rear_price,total) loop
    if exists(select 1 from public.products where slug=k.kit or sku=k.sku) then
      raise exception 'Kit already exists %', k.sku;
    end if;
    select id into strict f from public.products
      where slug=k.front_slug and sku=k.front_sku and manufacture_year=k.yr
        and status='active' and price_visible and coalesce(price,price_aed)=k.front_price for update;
    select id into strict r from public.products
      where slug=k.rear_slug and sku=k.rear_sku and manufacture_year=k.yr
        and status='active' and price_visible and coalesce(price,price_aed)=k.rear_price for update;
    if k.total <> 2*(k.front_price+k.rear_price) then raise exception 'Price mismatch %',k.sku; end if;
    callback := format('execute function public.kat_sync_matched_stock_v1(%L,%L,%L,%L)',
      k.kit,k.front_slug,k.rear_slug,k.yr);
    execute format('create trigger %I after insert on public.products
      for each row when (new.slug=%L) %s',k.sku||'_init',k.kit,callback);
    execute format('create trigger %I after update of status,manufacture_year,slug on public.products
      for each row when (new.id in (%L,%L)) %s',k.sku||'_component',f,r,callback);
    execute format('create trigger %I after insert or update of quantity,availability_status,product_id,branch_id
      on public.product_branch_availability for each row when (new.product_id in (%L,%L)) %s',
      'sync_'||k.sku||'_stock',f,r,callback);
    execute format('create trigger %I after delete or update of product_id
      on public.product_branch_availability for each row when (old.product_id in (%L,%L)) %s',
      'sync_'||k.sku||'_removal',f,r,callback);
  end loop;
end
$install$;

insert into public.products (slug, sku, brand_id, product_type, price, price_aed, price_visible, manufacture_year, tire_year, tire_pattern, tire_rim_diameter, season, run_flat, title, model, seo_title, meta_description, short_description, description, faq, size_display, whatsapp_message, status, featured, sort_order, suitable_cars, search_keywords, tags, warranty_months, warranty_text)
select k.slug, k.sku, front.brand_id, k.product_type, k.price, k.price_aed, k.price_visible, k.manufacture_year, k.tire_year, k.tire_pattern, k.tire_rim_diameter, k.season, k.run_flat, k.title, k.model, k.seo_title, k.meta_description, k.short_description, k.description, k.faq, k.size_display, k.whatsapp_message, k.status, k.featured, k.sort_order, k.suitable_cars, k.search_keywords, k.tags, k.warranty_months, k.warranty_text
from jsonb_populate_recordset(null::public.products, $kits$[
  {
    "slug": "pirelli-p-zero-pz4-bmw-star-275-35r22-315-30r22-set-2025",
    "sku": "KAT-BMW-PZ4-22-2025-SET4",
    "product_type": "tyre",
    "price": 5950,
    "price_aed": 5950,
    "price_visible": true,
    "manufacture_year": 2025,
    "tire_year": "2025",
    "tire_pattern": "P ZERO PZ4",
    "tire_rim_diameter": 22,
    "season": "Summer",
    "run_flat": false,
    "title": "Pirelli P ZERO PZ4 BMW ★ 22-inch set | 2 front + 2 rear | 2025",
    "model": "P ZERO PZ4 · BMW ★",
    "seo_title": "2025 Pirelli BMW ★ 22″ Tyre Set | Dubai & Sharjah",
    "meta_description": "Pirelli P ZERO PZ4 BMW ★ tyre set made in 2025. Two 275/35R22 fronts and two 315/30R22 rears. Check fitment in Dubai or Sharjah.",
    "short_description": "This 2025 BMW star-marked Pirelli set pairs two 275/35R22 104Y front tyres with two wider 315/30R22 107Y rears. Ask the Dubai or Sharjah branch to confirm both pairs before visiting.",
    "description": "This 2025 BMW star-marked Pirelli set pairs two 275/35R22 104Y front tyres with two wider 315/30R22 107Y rears. Ask the Dubai or Sharjah branch to confirm both pairs before visiting.\n\nCheck the BMW placard for 22-inch wheels with different front and rear sizes. Match the star and both load and speed ratings to the tyres specified for your car.",
    "faq": [
      {
        "question": "Is the 315/30R22 rear tyre the same as the Porsche N0 version?",
        "answer": "The rear tyre in this set carries the BMW star. A 315/30R22 tyre with a Porsche N0 marking has a different approval, even if the size and speed rating look the same."
      },
      {
        "question": "How can I check the warranty on this BMW set?",
        "answer": "Ask the branch for the warranty on each axle when confirming stock. The front and rear listings show different terms."
      }
    ],
    "size_display": "275/35R22 + 315/30R22",
    "whatsapp_message": "Please check one 2025 Pirelli P ZERO PZ4 BMW ★ set with 2 × 275/35R22 104Y front and 2 × 315/30R22 107Y rear. Can you confirm fitment and availability?",
    "status": "active",
    "featured": false,
    "sort_order": 5,
    "suitable_cars": [
      "BMW ★ (275/35R22 + 315/30R22)"
    ],
    "search_keywords": [
      "Pirelli P ZERO PZ4 BMW ★",
      "بيريللي P ZERO PZ4 بي إم دبليو ★",
      "P ZERO PZ4",
      "BMW ★",
      "2025",
      "Pirelli BMW ★ set",
      "BMW ★ 22 inch",
      "طقم إطارات بيريللي P ZERO PZ4 بي إم دبليو ★",
      "275/35R22 104Y",
      "315/30R22 107Y",
      "275/35R22",
      "315/30R22",
      "275/35/22",
      "315/30/22",
      "2753522",
      "3153022"
    ],
    "tags": [
      "Pirelli",
      "P ZERO PZ4",
      "BMW ★",
      "staggered-set",
      "275/35R22",
      "315/30R22",
      "★",
      "2025"
    ],
    "warranty_months": null,
    "warranty_text": null
  },
  {
    "slug": "pirelli-p-zero-pz4-bmw-star-hl275-35r23-hl315-30r23-set-2026",
    "sku": "KAT-BMW-PZ4HL-23-2026-SET4",
    "product_type": "tyre",
    "price": 11330,
    "price_aed": 11330,
    "price_visible": true,
    "manufacture_year": 2026,
    "tire_year": "2026",
    "tire_pattern": "P ZERO PZ4 HL",
    "tire_rim_diameter": 23,
    "season": "Summer",
    "run_flat": false,
    "title": "Pirelli P ZERO PZ4 HL BMW ★ 23-inch set | 2 front + 2 rear | 2026",
    "model": "P ZERO PZ4 HL · BMW ★ HL",
    "seo_title": "2026 Pirelli BMW ★ HL 23″ Tyre Set | Dubai & Sharjah",
    "meta_description": "Pirelli P ZERO PZ4 HL BMW ★ tyre set made in 2026. Two 275/35R23 fronts and two 315/30R23 rears. Check fitment in Dubai or Sharjah.",
    "short_description": "Four BMW star-marked P ZERO PZ4 tyres made in 2026. The front pair is HL275/35R23 108Y XL and the rear pair is HL315/30R23 111Y XL. Choose Dubai or Sharjah for fitting.",
    "description": "Four BMW star-marked P ZERO PZ4 tyres made in 2026. The front pair is HL275/35R23 108Y XL and the rear pair is HL315/30R23 111Y XL. Choose Dubai or Sharjah for fitting.\n\nLook for HL before the width on both sidewalls. Check 108Y at the front and 111Y at the rear against your specific BMW wheel package before ordering.",
    "faq": [
      {
        "question": "Do both sizes carry the BMW star and HL prefix?",
        "answer": "Yes. The front and rear PZ4 tyres in this 23-inch set both carry the BMW star, HL and XL markings. Send a photo of each axle’s sidewall if any marking differs."
      },
      {
        "question": "Can I order only the wider rear pair?",
        "answer": "Open the HL315/30R23 rear listing and choose two tyres. Selecting one full set here includes the two HL275/35R23 front tyres as well."
      }
    ],
    "size_display": "275/35R23 + 315/30R23",
    "whatsapp_message": "Please check one 2026 Pirelli P ZERO PZ4 HL BMW ★ set with 2 × HL275/35R23 108Y XL front and 2 × HL315/30R23 111Y XL rear. Can you confirm fitment and availability?",
    "status": "active",
    "featured": false,
    "sort_order": 6,
    "suitable_cars": [
      "BMW ★ HL (275/35R23 + 315/30R23)"
    ],
    "search_keywords": [
      "Pirelli P ZERO PZ4 HL BMW ★",
      "بيريللي P ZERO PZ4 HL بي إم دبليو ★",
      "P ZERO PZ4 HL",
      "BMW ★ HL",
      "2026",
      "Pirelli BMW ★ HL set",
      "BMW ★ HL 23 inch",
      "طقم إطارات بيريللي P ZERO PZ4 HL بي إم دبليو ★",
      "HL275/35R23 108Y XL",
      "HL315/30R23 111Y XL",
      "275/35R23",
      "315/30R23",
      "275/35/23",
      "315/30/23",
      "2753523",
      "3153023"
    ],
    "tags": [
      "Pirelli",
      "P ZERO PZ4 HL",
      "BMW ★ HL",
      "staggered-set",
      "275/35R23",
      "315/30R23",
      "★",
      "2026"
    ],
    "warranty_months": 24,
    "warranty_text": "2-Year Warranty"
  },
  {
    "slug": "continental-ecocontact-6-q-mo-gls-285-40r23-325-35r23-set-2026",
    "sku": "KAT-GLS-EC6Q-23-2026-SET4",
    "product_type": "tyre",
    "price": 13100,
    "price_aed": 13100,
    "price_visible": true,
    "manufacture_year": 2026,
    "tire_year": "2026",
    "tire_pattern": "EcoContact 6 Q MO ContiSilent FR",
    "tire_rim_diameter": 23,
    "season": "Summer",
    "run_flat": false,
    "title": "Continental EcoContact 6 Q MO · Mercedes GLS 23-inch set | 2 front + 2 rear | 2026",
    "model": "EcoContact 6 Q MO ContiSilent FR · Mercedes GLS MO",
    "seo_title": "2026 Continental Mercedes GLS MO 23″ Tyre Set | Dubai & Sharjah",
    "meta_description": "Continental EcoContact 6 Q MO · Mercedes GLS tyre set made in 2026. Two 285/40R23 fronts and two 325/35R23 rears. Check fitment in Dubai or Sharjah.",
    "short_description": "This Continental EcoContact 6 Q set for matching Mercedes-Benz GLS wheels includes two 285/40R23 107Y fronts and two 325/35R23 111Y rears. All four are 2026 MO ContiSilent FR tyres, with fitting in Dubai or Sharjah.",
    "description": "This Continental EcoContact 6 Q set for matching Mercedes-Benz GLS wheels includes two 285/40R23 107Y fronts and two 325/35R23 111Y rears. All four are 2026 MO ContiSilent FR tyres, with fitting in Dubai or Sharjah.\n\nGLS wheel options vary. Compare the two sizes, MO marking and load ratings with your vehicle documents. If your car specifies MO1 or a different load rating, ask the branch to check before ordering.",
    "faq": [
      {
        "question": "Does the 325/35R23 rear pair also have ContiSilent?",
        "answer": "Yes. Both the 285/40R23 front and the 325/35R23 rear listings specify EcoContact 6 Q MO with ContiSilent and FR. You can review each tyre separately below."
      },
      {
        "question": "Which photos help the branch verify my GLS fitment?",
        "answer": "Send the tyre placard and a clear sidewall photo from each axle. The team can compare the front 107Y and rear 111Y ratings before confirming fitting."
      }
    ],
    "size_display": "285/40R23 + 325/35R23",
    "whatsapp_message": "Please check one 2026 Continental EcoContact 6 Q MO · Mercedes GLS set with 2 × 285/40R23 107Y front and 2 × 325/35R23 111Y rear. Can you confirm fitment and availability?",
    "status": "active",
    "featured": false,
    "sort_order": 7,
    "suitable_cars": [
      "Mercedes GLS MO (285/40R23 + 325/35R23)"
    ],
    "search_keywords": [
      "Continental EcoContact 6 Q MO · Mercedes GLS",
      "كونتيننتال EcoContact 6 Q MO مرسيدس GLS",
      "EcoContact 6 Q MO ContiSilent FR",
      "Mercedes GLS MO",
      "2026",
      "Continental Mercedes GLS MO set",
      "Mercedes GLS MO 23 inch",
      "طقم إطارات كونتيننتال EcoContact 6 Q MO مرسيدس GLS",
      "285/40R23 107Y",
      "325/35R23 111Y",
      "285/40R23",
      "325/35R23",
      "285/40/23",
      "325/35/23",
      "2854023",
      "3253523"
    ],
    "tags": [
      "Continental",
      "EcoContact 6 Q MO ContiSilent FR",
      "Mercedes GLS MO",
      "staggered-set",
      "285/40R23",
      "325/35R23",
      "MO",
      "2026"
    ],
    "warranty_months": 24,
    "warranty_text": "2-Year Warranty"
  },
  {
    "slug": "pirelli-p-zero-porsche-n0-285-35r22-315-30r22-set-2025",
    "sku": "KAT-POR-N0-22-2025-SET4",
    "product_type": "tyre",
    "price": 5200,
    "price_aed": 5200,
    "price_visible": true,
    "manufacture_year": 2025,
    "tire_year": "2025",
    "tire_pattern": "P ZERO + P ZERO C1 N0",
    "tire_rim_diameter": 22,
    "season": "Summer",
    "run_flat": false,
    "title": "Pirelli P ZERO · Porsche N0 22-inch set | 2 front + 2 rear | 2025",
    "model": "P ZERO + P ZERO C1 N0 · Porsche N0",
    "seo_title": "2025 Pirelli Porsche N0 22″ Tyre Set | Dubai & Sharjah",
    "meta_description": "Pirelli P ZERO · Porsche N0 tyre set made in 2025. Two 285/35R22 fronts and two 315/30R22 rears. Check fitment in Dubai or Sharjah.",
    "short_description": "The 2025 Porsche N0 set combines two P ZERO 285/35R22 106Y XL front tyres and two P ZERO C1 315/30R22 107Y rear tyres. Check both pairs with the Dubai or Sharjah branch before visiting.",
    "description": "The 2025 Porsche N0 set combines two P ZERO 285/35R22 106Y XL front tyres and two P ZERO C1 315/30R22 107Y rear tyres. Check both pairs with the Dubai or Sharjah branch before visiting.\n\nMatch N0 and both axle specifications to the approved wheel package for your Porsche. Send both sidewall photos for confirmation if you see another N code or a different speed symbol.",
    "faq": [
      {
        "question": "Why does the rear listing say P ZERO C1?",
        "answer": "Our catalogue lists the 315/30R22 rear tyre as P ZERO C1 and the 285/35R22 front tyre as P ZERO. Both listings carry the Porsche N0 marking. Check the full specifications on each listing."
      },
      {
        "question": "Does the year 2025 refer to the Porsche model year?",
        "answer": "It is the production year of all four tyres. The branch can confirm the date codes and whether two tyres of each size are available together."
      }
    ],
    "size_display": "285/35R22 + 315/30R22",
    "whatsapp_message": "Please check one 2025 Pirelli P ZERO · Porsche N0 set with 2 × 285/35R22 106Y XL front and 2 × 315/30R22 107Y rear. Can you confirm fitment and availability?",
    "status": "active",
    "featured": false,
    "sort_order": 8,
    "suitable_cars": [
      "Porsche N0 (285/35R22 + 315/30R22)"
    ],
    "search_keywords": [
      "Pirelli P ZERO · Porsche N0",
      "بيريللي P ZERO بورشه N0",
      "P ZERO + P ZERO C1 N0",
      "Porsche N0",
      "2025",
      "Pirelli Porsche N0 set",
      "Porsche N0 22 inch",
      "طقم إطارات بيريللي P ZERO بورشه N0",
      "285/35R22 106Y XL",
      "315/30R22 107Y",
      "285/35R22",
      "315/30R22",
      "285/35/22",
      "315/30/22",
      "2853522",
      "3153022"
    ],
    "tags": [
      "Pirelli",
      "P ZERO + P ZERO C1 N0",
      "Porsche N0",
      "staggered-set",
      "285/35R22",
      "315/30R22",
      "N0",
      "2025"
    ],
    "warranty_months": 24,
    "warranty_text": "2-Year Warranty"
  }
]$kits$::jsonb) k
join (values
  ('pirelli-p-zero-pz4-bmw-star-275-35r22-315-30r22-set-2025', 'pirelli-p-zero-pz4-275-35r22-104y-bmw-star-2025'),
  ('pirelli-p-zero-pz4-bmw-star-hl275-35r23-hl315-30r23-set-2026', 'pirelli-p-zero-pz4-hl275-35r23-108y-xl-bmw-star-2026'),
  ('continental-ecocontact-6-q-mo-gls-285-40r23-325-35r23-set-2026', 'continental-ecocontact-6-q-285-40r23-107y-mo-contisilent-fr-2026'),
  ('pirelli-p-zero-porsche-n0-285-35r22-315-30r22-set-2025', 'pirelli-p-zero-285-35r22-106y-xl-porsche-n0-2025')
) source(kit_slug,front_slug) on source.kit_slug=k.slug
join public.products front on front.slug=source.front_slug;

-- Reuse the live catalogue photographs. Look up all product and image IDs at installation.
insert into public.product_images(product_id,image_url,alt_text,sort_order,is_primary)
select p.id, i.image_url, p.title || case when i.is_primary then '' else ' tread' end,
       i.sort_order,i.is_primary
from (values
  ('pirelli-p-zero-pz4-bmw-star-275-35r22-315-30r22-set-2025', 'pirelli-p-zero-pz4-275-35r22-104y-bmw-star-2025'),
  ('pirelli-p-zero-pz4-bmw-star-hl275-35r23-hl315-30r23-set-2026', 'pirelli-p-zero-pz4-hl275-35r23-108y-xl-bmw-star-2026'),
  ('continental-ecocontact-6-q-mo-gls-285-40r23-325-35r23-set-2026', 'continental-ecocontact-6-q-285-40r23-107y-mo-contisilent-fr-2026'),
  ('pirelli-p-zero-porsche-n0-285-35r22-315-30r22-set-2025', 'pirelli-p-zero-285-35r22-106y-xl-porsche-n0-2025')
) source(kit_slug,front_slug)
join public.products p on p.slug=source.kit_slug
join public.products front on front.slug=source.front_slug
join public.product_images i on i.product_id=front.id;
