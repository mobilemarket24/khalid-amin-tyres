-- Approved catalogue publication. Four designs, five distinct finish SKUs.
-- Single statement: any conflict rolls back this whole seed. Do not infer physical stock.
with spec(slug,sku,title,model,short_copy,body_copy,finish,seo,photo,on_car,alt,rank) as (
 values
('24-inch-wheel-3617-gloss-black','KAT-24-INCH-WHEEL-3617-GLOSS-BLACK','Cadillac-Style 24×10 Alloy Wheel 3617 · Gloss Black','3617','Gloss Black 24×10 alloy wheel 3617, ET +28 mm, centre bore 78.1 mm. Enquire in Dubai or Sharjah. Rims only.','Dense split spokes and an uninterrupted gloss-black face make the 3617 the most understated wheel in the collection. Pick it for a clean, monochrome look rather than a bright machined contrast. Supplier photo label: 6×139; confirm exact PCD, brake clearance and load rating with the branch.','Gloss Black','Cadillac-Style 24″ Wheel 3617 Gloss Black | UAE','/images/wheels/24-inch/3617-gloss-black.webp','/images/wheels/24-inch/on-car/3617-gloss-black.webp','Cadillac-Style 24×10 Alloy Wheel 3617 · Gloss Black – actual rim photo',401),
('24-inch-wheel-3651-black-machine-face','KAT-24-INCH-WHEEL-3651-BLACK-MACHINE-FACE','GMC-Style 24×10 Alloy Wheel 3651 · Black Machine Face','3651','Black Machine Face 24×10 alloy wheel 3651, ET +28 mm, centre bore 78.1 mm. Enquire in Dubai or Sharjah. Rims only.','Broad machined faces and black recesses give the 3651 a strong two-tone look. The machined accents around the outer face make the spoke pattern easy to see even from a distance. Supplier photo label: 6×139; confirm exact PCD, brake clearance and load rating with the branch.','Black Machine Face','GMC-Style 24″ Wheel 3651 Black Machine Face | UAE','/images/wheels/24-inch/3651-black-machine-face.webp','/images/wheels/24-inch/on-car/3651-black-machine-face.webp','GMC-Style 24×10 Alloy Wheel 3651 · Black Machine Face – actual rim photo',402),
('24-inch-wheel-3650-grey-machine-face','KAT-24-INCH-WHEEL-3650-GREY-MACHINE-FACE','GMC-Style 24×10 Alloy Wheel 3650 · Grey Machine Face','3650','Grey Machine Face 24×10 alloy wheel 3650, ET +28 mm, centre bore 78.1 mm. Enquire in Dubai or Sharjah. Rims only.','The 3650 pairs a grey base with wide, machined split spokes. Its softer contrast gives it a quieter, factory-inspired appearance compared with the black 3651. Supplier photo label: 6×139; confirm exact PCD, brake clearance and load rating with the branch.','Grey Machine Face','GMC-Style 24″ Wheel 3650 Grey Machine Face | UAE','/images/wheels/24-inch/3650-grey-machine-face.webp','/images/wheels/24-inch/on-car/3650-grey-machine-face.webp','GMC-Style 24×10 Alloy Wheel 3650 · Grey Machine Face – actual rim photo',403),
('24-inch-wheel-3622-gloss-black','KAT-24-INCH-WHEEL-3622-GLOSS-BLACK','Chevrolet-Style 24×10 Alloy Wheel 3622 · Gloss Black','3622','Gloss Black 24×10 alloy wheel 3622, ET +28 mm, centre bore 78.1 mm. Enquire in Dubai or Sharjah. Rims only.','The 3622 has wide, open windows between its glossy split spokes. It keeps the all-black finish but has a more open face than the 3617. Supplier photo label: 6×139; confirm exact PCD, brake clearance and load rating with the branch.','Gloss Black','Chevrolet-Style 24″ Wheel 3622 Gloss Black | UAE','/images/wheels/24-inch/3622-gloss-black.webp','/images/wheels/24-inch/on-car/3622-gloss-black.webp','Chevrolet-Style 24×10 Alloy Wheel 3622 · Gloss Black – actual rim photo',404),
('24-inch-wheel-3650-black-machine-face','KAT-24-INCH-WHEEL-3650-BLACK-MACHINE-FACE','GMC-Style 24×10 Alloy Wheel 3650 · Black Machine Face','3650','Black Machine Face 24×10 alloy wheel 3650, ET +28 mm, centre bore 78.1 mm. Enquire in Dubai or Sharjah. Rims only.','The black machine-face 3650 keeps the same broad, split-spoke layout as the grey version but uses deeper black pockets and bright machined edges. Open both finishes to see how the contrast changes the look on a dark SUV. Supplier photo label: 6×139; confirm exact PCD, brake clearance and load rating with the branch.','Black Machine Face','GMC-Style 24″ Wheel 3650 Black Machine Face | UAE','/images/wheels/24-inch/3650-black-machine-face.webp','/images/wheels/24-inch/on-car/3650-black-machine-face.webp','GMC-Style 24×10 Alloy Wheel 3650 · Black Machine Face – actual rim photo',405)
), inserted as (
 insert into public.products (
   product_type,status,featured,slug,sku,title,model,short_description,description,
   size_display,rim_diameter,rim_width,rim_pcd,rim_offset,rim_center_bore,rim_finish,
   price,price_aed,price_visible,seo_title,meta_description,sort_order
 )
 select 'rim','active',false,slug,sku,title,model,short_copy,body_copy,
   '24×10',24,10,'6×139','+28 mm','78.1 mm',finish,1750,1750,true,seo,short_copy,rank
 from spec
 returning id,slug
), images as (
 insert into public.product_images(product_id,image_url,alt_text,is_primary,sort_order)
 select p.id,v.url,v.alt,v.hero,v.rank from inserted p join spec s on s.slug=p.slug
 cross join lateral (values(s.photo,s.alt,true,0),(s.on_car,'AI on-car visualisation of model '||s.model,false,1)) v(url,alt,hero,rank)
 returning product_id
)
insert into public.product_branch_availability(product_id,branch_id,availability_status,quantity)
select p.id,x.branch,'unknown',null
from inserted p cross join (values('dubai'),('sharjah')) x(branch);
