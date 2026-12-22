// Server-only boundary for two structured decisions. No model tools, arbitrary
// prompts, cross-branch actions, publish endpoints, or request body logging.
import { salesDraft } from "./sales.mjs";
import { seoDraft } from "./seo.mjs";

const reply = (code, body) => Response.json(body, {
  status:code, headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Vary":"Origin, Authorization"}
});
const matchesKeys = (v, allowed) => v && typeof v === "object" && !Array.isArray(v)
  && Object.keys(v).every(k => allowed.includes(k));

export function createLimiter(now = Date.now) {
  // Additional per-instance guard; provider-level limits are still needed.
  let windowStart = now(), count = 0;
  return () => {
    const current = now();
    if (current - windowStart >= 60_000) { count = 0; windowStart = current; }
    return ++count <= 12;
  };
}
const limit = createLimiter();

async function admin(token, env, send) {
  const url = new URL(env.PUBLIC_SUPABASE_URL);
  if (url.protocol !== "https:" || !env.PUBLIC_SUPABASE_ANON_KEY) return 503;
  const headers = {apikey:env.PUBLIC_SUPABASE_ANON_KEY, Authorization:"Bearer "+token, "Content-Type":"application/json"};
  const check = async (path,opts={}) => send(url.origin+path, {headers,redirect:"error",signal:AbortSignal.timeout(5000),...opts});
  const user = await check("/auth/v1/user");
  if (!user.ok) return [401,403].includes(user.status) ? 401 : 503;
  if (!(await user.json())?.id) return 401;
  const role = await check("/rest/v1/rpc/is_admin",{method:"POST",body:"{}"});
  if (!role.ok) return 503;
  return await role.json() === true ? 200 : 403;
}

export async function decision(task, key, send) {
  if (!["sharjah_sales","sharjah_seo"].includes(task.name) || typeof task.input !== "string" ||
      task.input.length > 5000 || !task.schema || task.schema.additionalProperties !== false) throw Error("Invalid decision");
  const res = await send("https://api.openai.com/v1/responses", {
    method:"POST", redirect:"error", signal:AbortSignal.timeout(12000),
    headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},
    body:JSON.stringify({
      model:"gpt-5.4-mini", store:false, max_output_tokens:task.name === "sharjah_seo" ? 540 : 100, reasoning:{effort:"none"},
      instructions:task.instructions, input:task.input,
      text:{format:{type:"json_schema",name:task.name,schema:task.schema,strict:true}}
    })
  });
  if (!res.ok) throw Error("Unavailable");
  const data = await res.json();
  const parts = data?.output?.filter(item => item.type === "message").flatMap(item => item.content);
  if (data.status !== "completed" || parts?.length !== 1 || parts[0]?.type !== "output_text" ||
      typeof parts[0].text !== "string" || parts[0].text.length > 1500) throw Error("No decision");
  const value = JSON.parse(parts[0].text);
  if (!matchesKeys(value, Object.keys(task.schema.properties)) ||
      !task.schema.required.every(field => Object.hasOwn(value, field))) throw Error("Unexpected decision");
  return value;
}

export async function handleDesk(req, env, send = fetch, allow = limit) {
  if (req.method !== "POST") return reply(405,{error:"method"});
  const origin = new URL(req.url).origin;
  if (req.headers.get("origin") !== origin || !origin.startsWith("https://") ||
      origin !== env.KAT_SHARJAH_AI_ORIGIN || req.headers.get("x-kat") !== "sharjah-desk")
    return reply(403,{error:"origin"});
  const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token || token === env.PUBLIC_SUPABASE_ANON_KEY) return reply(401,{error:"session"});
  if (!/^application\/json(?:;|$)/i.test(req.headers.get("content-type")||"")) return reply(415,{error:"format"});
  if (Number(req.headers.get("content-length")) > 32768) return reply(413,{error:"size"});
  let payload;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 32768) return reply(413,{error:"size"});
    payload = JSON.parse(raw);
  } catch { return reply(400,{error:"invalid"}); }
  if (!matchesKeys(payload,["task","input"]) || !["status","sales","seo"].includes(payload.task))
    return reply(400,{error:"invalid"});
  const {task,input} = payload;
  if ((task === "sales" && (!matchesKeys(input,["language","message"]) || !["en","ar"].includes(input.language) ||
      typeof input.message !== "string" || !input.message.trim() || input.message.length > 600)) ||
      (task === "seo" && !matchesKeys(input,["from","to","target","report"])) ||
      (task === "status" && input !== undefined)) return reply(400,{error:"invalid"});
  try {
    const status = await admin(token,env,send);
    if (status !== 200) return reply(status,{error:"access"});
  } catch { return reply(503,{error:"access"}); }
  const enabled = env.KAT_SHARJAH_AI_ENABLED === "true" && Boolean(env.KAT_SHARJAH_OPENAI_KEY?.trim());
  if (task === "status") return reply(200,{enabled});
  if (!enabled) return reply(503,{error:"disabled"});
  if (!allow()) return reply(429,{error:"busy"});
  let used = false;
  async function ask(prompt) {
    if (used || prompt.name !== "sharjah_"+task) throw Error("Invalid task");
    used = true;
    return decision(prompt,env.KAT_SHARJAH_OPENAI_KEY,send);
  }
  try {
    const output = await (task === "sales" ? salesDraft(input,ask) : seoDraft(input,ask));
    return reply(200,output);
  } catch { return reply(400,{error:"invalid"}); }
}
