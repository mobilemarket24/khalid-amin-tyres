import { toCatalogue } from "../site-rows.mjs";

// Fixed upstream, fields and branch per endpoint. Never proxy input, a session or admin credentials.
const catalogue="https://hzkcofnklmwbhcbybstu.supabase.co/rest/v1/products";
const select="id,slug,sku,product_type,status,title,model,size_display,load_index,speed_rating,manufacture_year,tire_year,price,price_aed,price_visible,origin,brands(name),product_branch_availability!inner(branch_id,quantity,availability_status,updated_at)";
const response=(status,payload)=>Response.json(payload,{status,headers:{
  "Cache-Control":"private, no-store","Netlify-CDN-Cache-Control":"no-store",
  "X-Content-Type-Options":"nosniff","Vary":"Cookie, Origin, Authorization"
}});
export function ownerRequest(req,ctx,env,purpose="sharjah-catalogue") {
  const url=new URL(req.url);
  return Boolean(ctx?.user?.id && ctx.user.id===env.KAT_PILOT_OWNER_ID &&
    ctx?.site?.id && ctx.site.id===env.KAT_PILOT_SITE_ID &&
    url.protocol==="https:" && url.origin===env.KAT_SHARJAH_AI_ORIGIN &&
    (!req.headers.has("Origin") || req.headers.get("Origin")===url.origin) &&
    (!req.headers.has("sec-fetch-site") || req.headers.get("sec-fetch-site")==="same-origin") &&
    req.headers.get("x-kat")===purpose && !url.search);
}
export async function readCatalogue(env,send,now=Date.now(),city="sharjah") {
  if(!["sharjah","dubai"].includes(city))throw Error("Invalid branch");
  const apiKey=env.KAT_CATALOGUE_PUBLISHABLE;
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(apiKey??""))throw Error("No public access");
  const query=new URL(catalogue);
  query.search=new URLSearchParams({select,status:"eq.active",product_type:"in.(tyre,rim)",
    price_visible:"eq.true","product_branch_availability.branch_id":"eq."+city,
    order:"id.asc",limit:"1000"});
  const res=await send(query.href,{
    method:"GET",credentials:"omit",cache:"no-store",redirect:"error",
    headers:{apikey:apiKey,Accept:"application/json",Prefer:"count=exact","Cache-Control":"no-cache"},
    signal:AbortSignal.timeout(11500)
  });
  if(!res.ok || !res.headers.get("content-type")?.includes("application/json"))throw Error("Unavailable");
  const records=await res.json(),range=res.headers.get("content-range");
  if(!Array.isArray(records)||!records.length||records.length>1000||range!=="0-"+(records.length-1)+"/"+records.length)
    throw Error("Incomplete feed");
  const state=toCatalogue(records,now,city);
  if(!state.rows.length) throw Error("Empty feed");
  return state;
}
export async function serveCatalogue(req,ctx,env,send,city="sharjah") {
  if(req.method!=="GET")return response(405,{error:"read_only"});
  if(!["sharjah","dubai"].includes(city)||!ownerRequest(req,ctx,env,city+"-catalogue"))return response(403,{error:"access"});
  try {return response(200,await readCatalogue(env,send,Date.now(),city));}
  catch {return response(503,{error:"unavailable"});}
}
export default (req,ctx)=>serveCatalogue(req,ctx,process.env,fetch);
