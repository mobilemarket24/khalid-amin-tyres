import { handle } from "./handler.mjs";
const url = Deno.env.get("SUPABASE_URL");
const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
async function db(op: string,arg: Record<string,unknown>) {
  if (!url || !key) throw Error("storage");
  const r=await fetch(url+"/rest/v1/rpc/kat_account_api", {
    method:"POST", headers:{"Content-Type":"application/json",apikey:key,Authorization:"Bearer "+key},
    body:JSON.stringify({op,arg}),signal:AbortSignal.timeout(7000)
  });
  if (!r.ok) { await r.body?.cancel(); throw Error("storage"); }
  return r.json();
}
// Customer sessions and WebAuthn proofs are independent of the staff Supabase Auth JWTs.
Deno.serve(req=>handle(req,db));
