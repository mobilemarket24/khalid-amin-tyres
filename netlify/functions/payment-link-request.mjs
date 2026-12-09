// Sharjah manual pilot. This endpoint only inserts an unreviewed website lead.
const origin = "https://khalidamintyres.com";
const slug = "yokohama-bluearth-es32-195-65r15-95v-japan-2026";
const json = (statusCode, body) => ({statusCode, headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}, body:JSON.stringify(body)});
const normalize = (s) => String(s ?? "").trim()
  .replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) - (c <= "٩" ? 0x660 : 0x6f0)))
  .replace(/[\s()+-]/g,"").replace(/^00971/,"971").replace(/^05/,"9715");
export async function handler(event) {
  if (event.httpMethod !== "POST") return json(405,{error:"method"});
  if ((event.headers?.origin ?? event.headers?.Origin) !== origin) return json(403,{error:"origin"});
  if (event.isBase64Encoded || typeof event.body !== "string" || event.body.length>2048) return json(400,{error:"input"});
  let input;
  try { input=JSON.parse(event.body); } catch { return json(400,{error:"input"}); }
  if (!input || typeof input!=="object" || input.website || input.consent!==true) return json(400,{error:"input"});
  const {requestId,language,quantity} = input;
  const name = typeof input.name==="string" ? input.name.trim().replace(/\s+/g," ") : "";
  const phone = typeof input.phone==="string" ? normalize(input.phone) : "";
  if (typeof requestId!=="string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(requestId) ||
      !["en","ar"].includes(language) || ![1,2,4].includes(quantity) ||
      name.length<2 || name.length>80 || !/[\p{L}]/u.test(name) || /[\p{Cc}\p{Cf}<>]/u.test(name) ||
      !/^9715\d{8}$/.test(phone)) return json(400,{error:"input"});
  const reference = "PL-" + requestId.replaceAll("-","").slice(0,12).toUpperCase();
  const db = process.env.PUBLIC_SUPABASE_URL;
  const key = process.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!db || !key) return json(503,{error:"unavailable"});
  const headers={apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"};
  try {
    const query=new URLSearchParams({select:"id,title,size_display,price,price_aed,price_visible,product_branch_availability(branch_id,availability_status)",slug:"eq."+slug,status:"eq.active",product_type:"eq.tyre",limit:"1"});
    const lookup=await fetch(db+"/rest/v1/products?"+query,{headers,signal:AbortSignal.timeout(6500)});
    if (!lookup.ok) return json(503,{error:"unavailable"});
    const [product]=await lookup.json();
    if (!product || product.price_visible===false || !(Number(product.price??product.price_aed)>0) ||
        !product.product_branch_availability?.some(r=>r.branch_id==="sharjah" && ["in_stock","limited"].includes(r.availability_status))) return json(409,{error:"unavailable"});
    const record={
      id:requestId,
      customer_name:name,phone,whatsapp:phone,branch_id:"sharjah",lead_type:"tyre",status:"new",priority:"normal",language,
      source_page:(language==="ar"?"/ar":"")+"/products/"+slug+"/",
      product_id:product.id,product_title_snapshot:product.title,tyre_size:product.size_display,
      message:["Payment link request — "+reference,"Quantity: "+quantity,"WhatsApp contact for this order: agreed","Payment not collected. Confirm stock, final price and fitting time before sending a link. Check Geidea for successful payment before issuing a Daftra invoice."].join("\n")
    };
    const saved=await fetch(db+"/rest/v1/leads",{method:"POST",headers:{...headers,Prefer:"return=minimal"},body:JSON.stringify(record),signal:AbortSignal.timeout(6500)});
    if (!saved.ok) {
      const failure = await saved.json().catch(() => ({}));
      if (saved.status !== 409 || failure.code !== "23505" || !failure.message?.includes("leads_pkey"))
        return json(503,{error:"unavailable"});
    }
    return json(200,{reference});
  } catch { return json(503,{error:"unavailable"}); }
}
