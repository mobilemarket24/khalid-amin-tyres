// Server-side projection of published website listings for one branch only.
const positive=v=>Number.isSafeInteger(v)&&v>0;
const short=(s,size=190)=>String(s??"").trim().slice(0,size);
const price=n=>{
  if(typeof n!=="number" && typeof n!=="string")return null;
  const m=String(n).match(/^(\d+)(?:\.(\d{1,2})0*)?$/);
  if(!m)return null;
  const value=Number(m[1])*100+Number((m[2]??"").padEnd(2,"0"));
  return positive(value)&&Number.isSafeInteger(4*value)?value:null;
};
// Storefront ProductDetail lists these rims exclusively as a set of four.
const fourRims=new Set([
  "titania-5643-pm2-nut-17x8-5-6x135-et0","titania-5643-xtreme-17x9-6x135-et0",
  "method-1056-silver-17x8-5-5x127-et0","titania-tba-pm2-17x9-5-5x127-et-38",
  "titania-ff2131-u4b-17x9-5x127-et-12","silver-1063-17x8-5-6x139-7-et0",
  "7seven-1742-17x9-5x127-et0-matte-black"
]);
const kits=new Set(["yokohama-bluearth-gt-ae51-225-40r19-255-35r19-set-2026",
  "pirelli-p-zero-pz4-l-lamborghini-urus-23-inch-set-2025"]);
export function toCatalogue(products,now=Date.now(),city="sharjah") {
  if(!["sharjah","dubai"].includes(city))throw Error("Unknown branch");
  const rows=[];
  const unique=new Set();
  for(const p of products) {
    if(!p||p.status!=="active" || p.price_visible!==true || !["tyre","rim"].includes(p.product_type) ||
      typeof p.id!=="string" || typeof p.slug!=="string" || !/^[a-z0-9-]+$/.test(p.slug) || !p.title)continue;
    const branch=p.product_branch_availability?.filter?.(s=>s?.branch_id===city);
    if(branch?.length!==1 || (city==="sharjah" && /^DU/i.test(String(p.sku??"").trim())))continue;
    const a=branch[0];
    if (!["in_stock","limited","out_of_stock","order_only"].includes(a.availability_status))continue;
    const tag=p.slug;
    if(unique.has(tag))throw Error("Duplicate identity");
    unique.add(tag);
    const amount=price(p.price??p.price_aed);
    const priceConflict=p.price!=null&&p.price_aed!=null&&price(p.price)!==price(p.price_aed);
    const kit=p.product_type==="tyre"&&(kits.has(p.slug)||/\+/.test(p.size_display)||/\b(?:set|kit)\b/i.test(p.title));
    const years=[p.manufacture_year,p.tire_year].filter(v=>v!=null&&String(v).trim()!=="");
    const year=Number(years[0]);
    const yearConflict=p.product_type==="tyre" && years.some(v=>Number(v)!==year);

    rows.push({
      city,slug:p.slug,kind:kit?"kit":p.product_type,unit:kit?(kits.has(p.slug)?"set":"check"):"each",sku:short(p.sku,100),
      title:short(p.title),brand:short(p.brands?.name,80),model:short(p.model,100),
      size:short(p.size_display,60),rating:short([p.load_index,p.speed_rating].join(""),20),
      yearConflict,year:!yearConflict&&Number.isInteger(year)&&year>=1990&&year<2100?year:null,
      fourOnly:p.product_type==="rim"&&fourRims.has(p.slug),
      siteQty:Number.isSafeInteger(a.quantity)&&a.quantity>=0?a.quantity:null,
      siteStatus:a.availability_status,siteUpdated:a.updated_at||null,
      priceFils:priceConflict?null:amount,priceConflict,
      readAt:now
    });
  }
  return {city,asOf:new Date(now).toISOString(),rows};
}
