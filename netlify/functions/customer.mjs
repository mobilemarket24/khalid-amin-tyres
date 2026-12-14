import { createHash } from "node:crypto";
const hosts=new Set(["https://khalidamintyres.com","https://www.khalidamintyres.com"]);
const cookie="__Host-kat-customer";
const target="https://hzkcofnklmwbhcbybstu.supabase.co/functions/v1/kat-customers";
const token=v=>typeof v==="string"&&/^[0-9a-f]{64}$/.test(v);
const reply=(data,status,session)=>{
  const headers=new Headers({"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Vary":"Origin, Cookie"});
  if (session!==undefined) {
    headers.set("Set-Cookie",`${cookie}=${session}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${session?28800:0}`);
  }
  return Response.json(data,{status,headers});
};
async function customer(req,context) {
  const origin=req.headers.get("origin");
  if (!hosts.has(origin) || origin!==new URL(req.url).origin || req.method!=="POST" ||
      !req.headers.get("content-type")?.startsWith("application/json") || req.headers.get("x-kat")!=="account")
    return reply({error:"origin"},403);
  if (Number(req.headers.get("content-length"))>32768) return reply({error:"size"},413);
  const body=await req.text();
  if (body.length>32768) return reply({error:"size"},413);
  let action;
  try { action=JSON.parse(body).action; } catch { return reply({error:"invalid"},400); }
  const sid=context.cookies.get(cookie);
  if (!token(sid) && action==="me") return reply({guest:true},200);
  if (!token(sid) && action==="logout") return reply({ok:true},200,"");
  const headers={"Content-Type":"application/json","Origin":origin};
  if (token(sid)) headers["x-kat-session"]=sid;
  if (action==="begin") headers["x-kat-network"]=createHash("sha256").update(String(context.ip)).digest("hex");
  try {
    const upstream=await fetch(target,{method:"POST",body,headers,redirect:"error",signal:AbortSignal.timeout(14000)});
    const result=await upstream.json();
    if (!upstream.ok) return reply({error:result.error||"request"},upstream.status,action==="logout"?"":undefined);
    if (action==="finish") {
      if (!token(result.session)||!result.profile?.id) throw Error();
      return reply(result.profile,200,result.session);
    }
    if (action==="logout") return reply({ok:true},200,"");
    if ("session" in result) throw Error();
    return reply(result,200);
  } catch {
    return reply({error:"unavailable"},503,action==="logout"?"":undefined);
  }
}
export default customer;
