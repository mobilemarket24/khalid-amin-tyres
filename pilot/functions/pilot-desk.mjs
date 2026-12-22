import { createLimiter, decision } from "../../src/lib/sharjah-ai/gateway.mjs";
import { salesDraft } from "../../src/lib/sharjah-ai/sales.mjs";
import { seoDraft } from "../../src/lib/sharjah-ai/seo.mjs";
import { getStore } from "@netlify/blobs";

// The pilot accepts a selector only. All data comes from the desk's synthetic examples.
const sales = new Map([
  ["sales-en", { language: "en", message: "I need 4 tyres 275/60R20 fitted in Al Majaz." }],
  ["sales-ar", { language: "ar", message: "أحتاج ٤ إطارات ٢٧٥/٦٠R٢٠" }],
  ["alignment", { language: "en", message: "Wheel alignment for my Patrol" }],
]);
const seo = {
  from: "2026-01-01", to: "2026-01-28",
  report: { total_rows: 1, data: [{
    page: "https://khalidamintyres.com/wheel-alignment-sharjah/",
    country: "United Arab Emirates", search_type: "web", impressions: 80, clicks: 0, position: 15,
  }] },
};
// One persistent, create-only marker per approved example across instances and
// deploys of the private site. Never release it, even on timeout or bad output.
async function claimSample(sample) {
  const store = getStore({ name: "sharjah-pilot-once-v1", consistency: "strong" });
  const saved = await store.set(sample, "used", { onlyIfNew: true });
  return saved.modified === true;
}

export function createPilotDesk(claim) {
  const allow = createLimiter();
  return (req, context) => handleSample(req, context, allow, claim);
}

export default createPilotDesk(claimSample);
const reply = (status, body) => Response.json(body, {
  status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    "Vary": "Origin, Cookie, Authorization" },
});

async function readSample(req) {
  const reader = req.body?.getReader();
  if (!reader) throw Error("Missing sample");
  const bytes = new Uint8Array(256);
  let offset = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (offset + value.byteLength > bytes.length) {
        await reader.cancel();
        return null;
      }
      bytes.set(value, offset);
      offset += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, offset));
  const payload = JSON.parse(text);
  // No allowed selector contains a comma. Also reject duplicate keys collapsed by JSON.parse.
  if (text.includes(",") || !payload || typeof payload !== "object" ||
      !Object.hasOwn(payload, "sample") || typeof payload.sample !== "string" || Object.keys(payload).length !== 1) throw Error("Invalid sample");
  return payload.sample;
}

async function handleSample(req, context, allow, claim) {
  if (req.method !== "POST") return reply(405, { error: "method" });
  const env = process.env;
  const origin = new URL(req.url).origin;
  // Only trust Netlify's server context. Headers and cookies cannot supply either identity.
  if (!env.KAT_PILOT_OWNER_ID?.trim() || context?.user?.id !== env.KAT_PILOT_OWNER_ID ||
      !env.KAT_PILOT_SITE_ID?.trim() || context?.site?.id !== env.KAT_PILOT_SITE_ID ||
      !origin.startsWith("https://") || origin !== env.KAT_SHARJAH_AI_ORIGIN ||
      req.headers.get("origin") !== origin || req.headers.get("x-kat") !== "sharjah-pilot")
    return reply(403, { error: "access" });
  if (!/^application\/json(?:\s*;\s*charset=(?:utf-8|"utf-8"))?$/i.test(req.headers.get("content-type") ?? ""))
    return reply(415, { error: "format" });
  if (Number(req.headers.get("content-length")) > 256) return reply(413, { error: "size" });
  let sample;
  try {
    sample = await readSample(req);
  } catch {
    return reply(400, { error: "invalid" });
  }
  if (sample === null) return reply(413, { error: "size" });
  const key = env.KAT_SHARJAH_OPENAI_KEY;
  const enabled = env.KAT_SHARJAH_AI_ENABLED === "true" && Boolean(key?.trim());
  if (sample === "status") return reply(200, { enabled });
  if (sample !== "seo" && !sales.has(sample)) return reply(400, { error: "invalid" });
  if (!enabled) return reply(503, { error: "disabled" });
  if (!allow()) return reply(429, { error: "busy" });
  try {
    if (await claim(sample) !== true) return reply(409, { error: "used" });
  } catch {
    return reply(503, { error: "unavailable" });
  }

  let used = false;
  const ask = task => {
    if (used || task.name !== (sample === "seo" ? "sharjah_seo" : "sharjah_sales")) throw Error("Invalid task");
    used = true;
    return decision(task, key, fetch);
  };
  try {
    return reply(200, await (sample === "seo" ? seoDraft(seo, ask) : salesDraft(sales.get(sample), ask)));
  } catch {
    return reply(503, { error: "unavailable" });
  }
}
