import test from "node:test";
import assert from "node:assert/strict";
import { handleDesk, createLimiter } from "../src/lib/sharjah-ai/gateway.mjs";
import { publicSharjahRows, optionsFor } from "../src/lib/sharjah-ai/catalogue.mjs";

const origin = "https://desk.example.invalid";
const backend = "https://accounts.example.invalid";
const modelURL = "https://api.openai.com/v1/responses";
const identity = backend + "/auth/v1/user", role = backend + "/rest/v1/rpc/is_admin";
const env = {
  KAT_SHARJAH_AI_ORIGIN: origin, PUBLIC_SUPABASE_URL: backend, PUBLIC_SUPABASE_ANON_KEY: "mock-public",
  KAT_SHARJAH_AI_ENABLED: "true", KAT_SHARJAH_OPENAI_KEY: "mock-model-key",
};
const sales = { task: "sales", input: { language: "en", message: "I'm ExampleName. I need 4 tyres 275/60R20 in Al Majaz." } };
const row = { page: "https://khalidamintyres.com/tyres-sharjah/", country: "United Arab Emirates",
  search_type: "web", clicks: 0, impressions: 55, position: 12 };
const seo = { task: "seo", input: { from: "2026-10-01", to: "2026-10-28", target: "/tyres-sharjah/",
  report: { total_rows: 2, data: [row, { ...row, page: "https://khalidamintyres.com/rims-sharjah/" }] } } };

function completion(value) {
  return { status: "completed", output: [{ type: "message", content: [
    { type: "output_text", text: JSON.stringify(value) },
  ] }] };
}

// All external dependencies are injected; record every attempt, including unexpected URLs.
async function run(payload = sales, { config, headers, method = "POST", host = origin,
  raw, allow = () => true, user, admin, provider } = {}) {
  const calls = [];
  const req = new Request(host + "/.netlify/functions/sharjah-desk", {
    method, headers: { origin: host, "x-kat": "sharjah-desk", authorization: "Bearer mock-admin",
      "content-type": "application/json; charset=utf-8", ...headers },
    body: method === "GET" ? undefined : raw ?? JSON.stringify(payload),
  });
  const send = async (url, init) => {
    calls.push({ url, ...init });
    if (url === identity) return user ? user() : Response.json({ id: "test-user" });
    if (url === role) return admin ? admin() : Response.json(true);
    if (url === modelURL) return provider ? provider(JSON.parse(init.body)) : Response.json(completion({ intent: "tyre" }));
    throw new Error("Unexpected endpoint");
  };
  const res = await handleDesk(req, { ...env, ...config }, send, allow);
  assert.equal(res.headers.get("cache-control"), "private, no-store");
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.match(res.headers.get("vary"), /Origin.*Authorization/i);
  const data = await res.json();
  assert.doesNotMatch(JSON.stringify(data), /mock-(?:admin|model-key|public)|test-user|ExampleName|private-error/i);
  return { code: res.status, data, calls, urls: calls.map(call => call.url) };
}

test("reject wrong origin, method, session, content type and excessive bytes before any upstream calls", async () => {
  const http = "http://desk.example.invalid";
  for (const [code, opts] of [
    [405, { method: "GET" }], [403, { headers: { origin: "" } }],
    [403, { headers: { origin: "https://other.example.invalid" } }],
    [403, { host: origin + ".invalid" }], [403, { host: http, config: { KAT_SHARJAH_AI_ORIGIN: http } }],
    [403, { headers: { "x-kat": "" } }], [403, { config: { KAT_SHARJAH_AI_ORIGIN: undefined } }],
    [401, { headers: { authorization: "" } }], [401, { headers: { authorization: "Bearer mock-public" } }],
    [415, { headers: { "content-type": "text/plain" } }], [413, { headers: { "content-length": "32769" } }],
    [413, { raw: JSON.stringify("ت".repeat(17000)) }], [400, { raw: "{" }],
  ]) {
    const result = await run(sales, opts);
    assert.equal(result.code, code);
    assert.deepEqual(result.urls, []);
  }
});

test("only supported task and field combinations reach the gateway", async () => {
  for (const payload of [null, [], {}, { task: "publish" }, { task: "status", input: {} },
    { ...sales, tools: [] }, { ...sales, input: { ...sales.input, branch: "dubai" } },
    { ...sales, input: { language: "ar", message: " " } }, { ...sales, input: { language: "fa", message: "tyres" } },
    { ...sales, input: { language: "en", message: "x".repeat(601) } }, { ...seo, input: { ...seo.input, raw: "private" } }]) {
    const result = await run(payload);
    assert.equal(result.code, 400);
    assert.deepEqual(result.urls, []);
  }
});

test("a signed-in session alone does not grant admin access; failures are closed", async () => {
  for (const [code, urls, opts] of [
    [503, [], { config: { PUBLIC_SUPABASE_URL: "http://accounts.example.invalid" } }],
    [503, [], { config: { PUBLIC_SUPABASE_ANON_KEY: "" } }],
    [401, [identity], { user: () => Response.json({}, { status: 401 }) }],
    [401, [identity], { user: () => Response.json({}) }],
    [503, [identity], { user: () => { throw Error("private-error"); } }],
    [503, [identity, role], { admin: () => new Response("private-error", { status: 500 }) }],
    [403, [identity, role], { admin: () => Response.json("true") }],
    [403, [identity, role], { admin: () => Response.json(false) }],
  ]) {
    const result = await run(sales, opts);
    assert.equal(result.code, code);
    assert.deepEqual(result.urls, urls);
    assert.deepEqual(result.data, { error: "access" });
  }
  const check = await run({ task: "status" }, { admin: () => Response.json(false) });
  assert.equal(check.code, 403);
});

test("status is admin-only; explicit enablement and a nonblank server key are both required", async () => {
  for (const config of [{ KAT_SHARJAH_AI_ENABLED: "false" }, { KAT_SHARJAH_AI_ENABLED: undefined },
    { KAT_SHARJAH_OPENAI_KEY: " " }, { KAT_SHARJAH_OPENAI_KEY: undefined }]) {
    const status = await run({ task: "status" }, { config });
    assert.deepEqual(status.data, { enabled: false });
    assert.deepEqual(status.urls, [identity, role]);
    for (const task of [sales, seo]) {
      const result = await run(task, { config });
      assert.equal(result.code, 503);
      assert.equal(result.data.error, "disabled");
      assert.deepEqual(result.urls, [identity, role]);
    }
  }
  const status = await run({ task: "status" }, { allow: () => false });
  assert.deepEqual(status.data, { enabled: true });
  assert.deepEqual(status.urls, [identity, role]);
});

test("sales authenticates first, separates credentials and sends only cue names to one strict model call", async () => {
  const result = await run();
  assert.equal(result.code, 200);
  assert.deepEqual(result.urls, [identity, role, modelURL]);
  const [account, permission, model] = result.calls;
  for (const call of result.calls) {
    assert.equal(call.redirect, "error");
    assert.ok(call.signal instanceof AbortSignal);
  }
  for (const call of [account, permission]) {
    assert.equal(call.headers.Authorization, "Bearer mock-admin");
    assert.equal(call.headers.apikey, env.PUBLIC_SUPABASE_ANON_KEY);
    assert.doesNotMatch(JSON.stringify(call), /mock-model-key|ExampleName|275|Majaz/i);
  }
  assert.equal(permission.method, "POST");
  assert.equal(permission.body, "{}");
  assert.equal(model.method, "POST");
  assert.equal(model.headers.Authorization, "Bearer mock-model-key");
  assert.doesNotMatch(JSON.stringify(model), /mock-admin|mock-public|test-user|ExampleName|Majaz|275|I need/i);
  const body = JSON.parse(model.body);
  assert.equal(body.store, false);
  assert.ok(!body.tools && !body.previous_response_id);
  assert.equal(body.text.format.name, "sharjah_sales");
  assert.equal(body.text.format.strict, true);
  assert.equal(body.text.format.schema.additionalProperties, false);
  assert.deepEqual(JSON.parse(body.input).sort(), ["quantity", "tyre", "tyre_size"]);
  assert.deepEqual([result.data.mode, result.data.intent, result.data.size, result.data.quantity],
    ["model", "tyre", "275/60R20", 4]);
  const blocked = await run({ task: "sales", input: { language: "en", message: "Stop texting me" } });
  assert.deepEqual(blocked.urls, [identity, role]);
  assert.equal(blocked.data.mode, "manual");
  assert.equal(blocked.data.draft, null);
});

test("SEO sends only one canonical page and approved phrases; requires bilingual review", async () => {
  const result = await run(seo, { provider: payload => {
    const { en, ar } = JSON.parse(payload.input).options.confirm;
    return Response.json(completion({ focus: "title", angle: "confirm",
      enTitle: en.title, arTitle: ar.title, enDescription: en.description, arDescription: ar.description }));
  } });
  assert.equal(result.code, 200);
  assert.deepEqual(result.urls, [identity, role, modelURL]);
  const body = JSON.parse(result.calls[2].body);
  assert.equal(body.text.format.name, "sharjah_seo");
  assert.equal(body.text.format.strict, true);
  assert.equal(body.store, false);
  assert.doesNotMatch(body.input, /rims-sharjah|https?:|2026-10|test-user|mock-/);
  const { target, metrics, options } = JSON.parse(body.input);
  assert.equal(target, seo.input.target);
  assert.equal(metrics.impressions, 55);
  assert.equal(result.data.reviewRequired, true);
  assert.equal(result.data.mode, "model");
  assert.deepEqual(result.data.en, options.confirm.en);
  assert.deepEqual(result.data.ar, options.confirm.ar);
  const invalid = await run({ task: "seo", input: { ...seo.input, target: "/tyres-dubai/" } });
  assert.equal(invalid.code, 400);
  assert.ok(!invalid.urls.includes(modelURL));
});

test("provider outages, refusals, malformed or expanded responses never leak provider text", async () => {
  const valid = completion({ intent: "tyre" });
  for (const provider of [
    () => { throw Error("private-error"); }, () => new Response("private-error", { status: 429 }),
    () => new Response("private-error"), () => Response.json({ ...valid, status: "incomplete" }),
    () => Response.json({ ...valid, output: [...valid.output, ...valid.output] }),
    () => Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "refusal" }] }] }),
    () => Response.json(completion({})), () => Response.json(completion({ intent: "tyre", extra: "private-error" })),
    () => Response.json(completion({ intent: "x".repeat(1600) })),
  ]) {
    const result = await run(sales, { provider });
    assert.deepEqual(result.urls, [identity, role, modelURL]);
    assert.equal(result.data.mode, "local");
    assert.equal(result.data.quantity, 4);
  }
  const bad = await run(sales, { provider: () => Response.json(completion({ intent: "rim" })) });
  assert.equal(bad.data.mode, "manual");
  assert.equal(bad.data.draft, null);
  const fallback = await run(seo, { provider: () => Response.json(completion({ intent: "private-error" })) });
  assert.equal(fallback.data.mode, "local");
  assert.equal(fallback.data.reviewRequired, true);
});

test("the per-instance limiter resets after 60s and an exhausted budget blocks model requests", async () => {
  let now = 0;
  const allow = createLimiter(() => now);
  for (let i = 0; i < 12; i++) assert.equal(allow(), true);
  now = 59999;
  assert.equal(allow(), false);
  for (const task of [sales, seo]) {
    const blocked = await run(task, { allow });
    assert.equal(blocked.code, 429);
    assert.deepEqual(blocked.urls, [identity, role]);
  }
  now = 60000;
  const reset = await run(sales, { allow });
  assert.equal(reset.data.mode, "model");
});

const size = "275/60R20";
const listing = {
  slug: "alpha", brandName: "Alpha", model: "Tour", title: "Fallback", rating: "115H", year: 2026,
  each: 365.29, priceVisible: true, stock: { sharjah: "set", dubai: "set" }, pairStock: { sharjah: true },
  wholesale: "private", product_branch_availability: [{ branch_id: "sharjah", quantity: 17 }],
};
const catalogue = (...items) => publicSharjahRows([{ size, items }]);

test("catalogue projects public Sharjah unit fields only, excluding kits and invalid listings", () => {
  assert.deepEqual(catalogue(listing), [{ size, slug: "alpha", title: "Alpha Tour", rating: "115H",
    year: 2026, fils: 36529, setListed: true, pairListed: true }]);
  const invalid = [
    { kit: { total: 800 } }, { priceVisible: false }, { priceVisible: undefined }, { priceVisible: "true" },
    ...[0, -1, NaN, Infinity, Number.MAX_SAFE_INTEGER, "365", null, 0.001].map(each => ({ each })),
    { stock: { dubai: "set" } }, { stock: { sharjah: "out_of_stock" } }, { stock: null },
    { slug: "../other" }, { slug: "alpha?x" }, { slug: undefined }, { slug: null }, { slug: 123 },
    { brandName: "", model: "", title: " " },
  ];
  for (const extra of invalid) assert.deepEqual(catalogue({ ...listing, ...extra }), [], JSON.stringify(extra));
  assert.deepEqual(publicSharjahRows([{ size: "275/60ZR20", items: [listing] }]), []);
});

test("exact size, branch-specific pair and set flags govern totals in integer fils", () => {
  const rows = catalogue(listing,
    { ...listing, slug: "pair", year: 2025, stock: { sharjah: "limited" } },
    { ...listing, slug: "single", stock: { sharjah: "limited", dubai: "set" }, pairStock: { dubai: true }, each: 299.99 },
    { ...listing, slug: "check", stock: { sharjah: "check" }, pairStock: {}, each: 400 });
  const draft = { intent: "tyre", mode: "model", draft: "Draft", size };
  const totals = quantity => optionsFor(rows, { ...draft, quantity }).map(item => item.totalFils);
  assert.deepEqual(optionsFor(rows, draft).map(item => item.slug), ["single", "alpha", "pair", "check"]);
  assert.deepEqual(totals(1), [29999, 36529, 36529, 40000]);
  assert.deepEqual(totals(2), [null, 73058, 73058, null]);
  assert.deepEqual(totals(4), [null, 146116, null, null]);
  for (const qty of [3, 8, "4", undefined, null]) assert.deepEqual(totals(qty), [null, null, null, null]);
  for (const extra of [{ mode: "manual" }, { draft: null }, { intent: "rim" }, { size: "275/65R20" }]) {
    assert.deepEqual(optionsFor(rows, { ...draft, ...extra }), []);
  }
  assert.deepEqual(optionsFor(rows, null), []);
  assert.deepEqual(rows.map(row => row.slug), ["alpha", "pair", "single", "check"]);
});
