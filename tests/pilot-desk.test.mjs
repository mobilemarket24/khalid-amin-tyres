import test from "node:test";
import assert from "node:assert/strict";
import { createPilotDesk } from "../pilot/functions/pilot-desk.mjs";

const env = {
  KAT_PILOT_OWNER_ID: "mock-owner", KAT_PILOT_SITE_ID: "mock-site",
  KAT_SHARJAH_AI_ORIGIN: "https://pilot.example.invalid",
  KAT_SHARJAH_AI_ENABLED: "true", KAT_SHARJAH_OPENAI_KEY: "mock-key",
};
const owner = { user: { id: env.KAT_PILOT_OWNER_ID }, site: { id: env.KAT_PILOT_SITE_ID } };
const fakeHeaders = {
  authorization: "Bearer mock-browser", cookie: "session=mock-browser",
  "x-nf-client-context": JSON.stringify(owner), "x-nf-site-id": env.KAT_PILOT_SITE_ID,
  "x-nf-user-id": env.KAT_PILOT_OWNER_ID, "x-user-id": env.KAT_PILOT_OWNER_ID,
};

const complete = decision => Response.json({
  status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(decision) }] }],
});

// A single synchronous check-and-set models the store's first-write guarantee.
// Only injected handlers run here. No request touches the site's persistent store.
function oneUse(attempts = []) {
  const claimed = new Set();
  return async sample => {
    attempts.push(sample);
    if (claimed.has(sample)) return false;
    claimed.add(sample);
    return true;
  };
}

async function run(sample, {
  handler, context = owner, config = {}, origin = env.KAT_SHARJAH_AI_ORIGIN,
  headers = {}, method = "POST", body, answer = () => complete({ intent: "tyre" }),
} = {}) {
  const request = new Request(origin + "/.netlify/functions/pilot-desk", {
    method, headers: { origin, "content-type": "application/json; charset=utf-8", "x-kat": "sharjah-pilot", ...headers },
    body: method === "GET" ? undefined : body ?? JSON.stringify({ sample }),
  });
  const calls = [], claims = [];
  const serve = handler ?? createPilotDesk(oneUse(claims));
  const previousEnv = process.env, previousFetch = globalThis.fetch;
  let response;
  try {
    process.env = { ...env, ...config };
    globalThis.fetch = async (url, init) => {
      calls.push({ url, ...init });
      return answer(JSON.parse(init.body));
    };
    response = await serve(request, context);
  } finally {
    process.env = previousEnv;
    globalThis.fetch = previousFetch;
  }
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  const data = await response.json();
  assert.doesNotMatch(JSON.stringify(data), /mock-|provider-internal|pilot\.example|raw-input/);
  for (const call of calls) {
    assert.equal(call.url, "https://api.openai.com/v1/responses");
    assert.equal(call.headers.Authorization, "Bearer mock-key");
    assert.equal(call.redirect, "error");
    assert.doesNotMatch(call.body, /mock-|example\.invalid|raw-input|Al Majaz|275\/60|٢٧٥|Patrol/);
    const payload = JSON.parse(call.body);
    assert.equal(payload.store, false);
    assert.equal(payload.text.format.strict, true);
    assert.equal(payload.tools, undefined);
  }
  if (!handler) {
    // Validation, authorization, disabled and status paths must never spend a slot.
    assert.deepEqual(claims, response.status === 200 && sample !== "status" ? [sample] : []);
  }
  return { status: response.status, calls, data };
}

test("only a trusted owner and matching site can check status or run a sample, even with spoofed headers", async () => {
  for (const options of [
    { context: null }, { context: {} }, { context: { site: owner.site } }, { context: { user: owner.user } },
    { context: { ...owner, user: { id: "other" } } }, { context: { ...owner, site: { id: "other" } } },
    { config: { KAT_PILOT_OWNER_ID: undefined }, context: { site: owner.site } },
    { config: { KAT_PILOT_SITE_ID: undefined }, context: { user: owner.user } },
    { config: { KAT_PILOT_OWNER_ID: "" }, context: { ...owner, user: { id: "" } } },
    { config: { KAT_PILOT_SITE_ID: " " }, context: { ...owner, site: { id: " " } } },
  ]) {
    for (const sample of ["status", "sales-en"]) {
      const result = await run(sample, { ...options, headers: fakeHeaders });
      assert.equal(result.status, 403);
      assert.equal(result.calls.length, 0);
    }
  }
});

test("POST requires exact HTTPS request origin, site origin, pilot header and JSON", async () => {
  const http = "http://pilot.example.invalid";
  for (const [status, options] of [
    [405, { method: "GET" }], [403, { headers: { origin: "" } }],
    [403, { headers: { origin: "https://other.example.invalid" } }],
    [403, { origin: "https://other.example.invalid" }],
    [403, { origin: http, config: { KAT_SHARJAH_AI_ORIGIN: http } }],
    [403, { config: { KAT_SHARJAH_AI_ORIGIN: undefined } }],
    [403, { headers: { "x-kat": "sharjah-desk" } }], [403, { headers: { "x-kat": "" } }],
    [415, { headers: { "content-type": "text/plain" } }],
  ]) {
    const result = await run("sales-en", options);
    assert.equal(result.status, status);
    assert.deepEqual(result.calls, []);
  }
});

test("only the five single-key sample requests are accepted, with an actual UTF-8 limit of 256 bytes", async () => {
  for (const body of ["", "{", "null", "[]", "{}", '"seo"', '{"sample":null}', '{"sample":[]}', '{"sample":"other"}',
    '{"sample":"constructor"}', '{"sample":"__proto__"}', '{"sample":"sales-en","sample":"seo"}',
    '{"sample":"sales-ar","message":"raw-input"}', '{"sample":"seo","report":{}}', '{"sample":"status","token":null}']) {
    const result = await run("status", { body });
    assert.equal(result.status, 400, body);
    assert.deepEqual(result.calls, []);
  }
  const raw = JSON.stringify({ sample: "status" });
  assert.equal((await run("status", { body: raw.padEnd(256) })).status, 200);
  for (const options of [{ headers: { "content-length": "257" } }, { body: raw.padEnd(257) },
    { body: JSON.stringify({ sample: "ع".repeat(130) }), headers: { "content-length": "1" } }]) {
    const result = await run("sales-en", options);
    assert.equal(result.status, 413);
    assert.deepEqual(result.calls, []);
  }
});

test("status discloses only whether the server is configured; disabled samples never call the model", async () => {
  const status = await run("status");
  assert.deepEqual(status.data, { enabled: true });
  assert.deepEqual(status.calls, []);
  for (const config of [{ KAT_SHARJAH_AI_ENABLED: "false" }, { KAT_SHARJAH_AI_ENABLED: "TRUE" },
    { KAT_SHARJAH_OPENAI_KEY: " " }, { KAT_SHARJAH_OPENAI_KEY: undefined }]) {
    assert.deepEqual((await run("status", { config })).data, { enabled: false });
    const disabled = await run("seo", { config });
    assert.equal(disabled.status, 503);
    assert.equal(disabled.calls.length, 0);
  }
});

test("three fixed sales samples use only local signals and return the expected language and facts", async () => {
  for (const [sample, intent, cues] of [
    ["sales-en", "tyre", ["tyre", "fitting", "tyre_size", "quantity"]],
    ["sales-ar", "tyre", ["tyre", "tyre_size", "quantity"]],
    ["alignment", "service", ["vehicle", "alignment"]],
  ]) {
    const result = await run(sample, { headers: fakeHeaders, answer: () => complete({ intent }) });
    assert.equal(result.status, 200);
    assert.equal(result.calls.length, 1);
    const task = JSON.parse(result.calls[0].body);
    assert.equal(task.text.format.name, "sharjah_sales");
    assert.deepEqual(JSON.parse(task.input), cues);
    assert.deepEqual([result.data.mode, result.data.intent], ["model", intent]);
    assert.equal(/\p{Script=Arabic}/u.test(result.data.draft), sample === "sales-ar");
    assert.equal(result.data.quantity, intent === "tyre" ? 4 : null);
    assert.equal(result.data.size, intent === "tyre" ? "275/60R20" : null);
  }
});

function answerSEO(payload) {
  const { en, ar } = JSON.parse(payload.input).options.prepare;
  return complete({ focus: "title", angle: "prepare", enTitle: en.title, arTitle: ar.title,
    enDescription: en.description, arDescription: ar.description });
}

test("SEO uses the default synthetic report and only a verified bilingual proposal", async () => {
  const result = await run("seo", { answer: answerSEO });
  assert.equal(result.status, 200);
  assert.equal(result.calls.length, 1);
  const task = JSON.parse(result.calls[0].body);
  assert.equal(task.text.format.name, "sharjah_seo");
  const { metrics, target } = JSON.parse(task.input);
  assert.equal(target, "/wheel-alignment-sharjah/");
  assert.deepEqual(metrics, { path: target, clicks: 0, impressions: 80, ctrPercent: 0, position: 15 });
  assert.deepEqual([result.data.mode, result.data.target, result.data.reviewRequired], ["model", target, true]);
  assert.match(result.data.en.title, /Wheel Alignment/);
  assert.match(result.data.ar.title, /الشارقة/);
});

test("provider exceptions and unexpected responses stay private and fall back locally", async () => {
  for (const answer of [() => { throw Error("provider-internal"); },
    () => new Response("provider-internal", { status: 401 }),
    () => complete({ intent: "tyre", draft: "provider-internal" })]) {
    const claim = oneUse();
    const result = await run("sales-en", { answer, handler: createPilotDesk(claim) });
    assert.equal(result.status, 200);
    assert.equal(result.data.mode, "local");
    assert.equal(result.calls.length, 1);
    const retry = await run("sales-en", { handler: createPilotDesk(claim) });
    assert.equal(retry.status, 409);
    assert.deepEqual(retry.data, { error: "used" });
    assert.equal(retry.calls.length, 0);
  }
});

test("the pilot shares one in-instance budget across sample types; status never spends it", async () => {
  const handler = createPilotDesk(async () => true);
  for (let i = 0; i < 12; i++) {
    const result = await run("sales-en", { handler });
    assert.equal(result.status, 200);
    assert.equal(result.data.mode, "model");
    assert.equal(result.calls.length, 1);
  }
  const blocked = await run("seo", { handler });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.calls.length, 0);
  assert.deepEqual((await run("status", { handler })).data, { enabled: true });
});

test("two handlers racing for each fixed sample spend exactly one slot per key", async () => {
  const attempts = [];
  const claim = oneUse(attempts);
  const first = createPilotDesk(claim), second = createPilotDesk(claim);
  const samples = ["sales-en", "sales-ar", "alignment", "seo"];
  for (const sample of samples) {
    // Keep both concurrent requests inside the same mocked transport and environment.
    const answer = sample === "seo" ? answerSEO : () => complete({ intent: sample === "alignment" ? "service" : "tyre" });
    const result = await run(sample, { answer, handler: async (request, context) => {
      const pair = await Promise.all([first(request.clone(), context), second(request, context)]);
      assert.deepEqual(pair.map(r => r.status).sort(), [200, 409]);
      assert.deepEqual(await pair.find(r => r.status === 409).json(), { error: "used" });
      return pair.find(r => r.status === 200);
    } });
    assert.equal(result.data.mode, "model");
    assert.equal(result.calls.length, 1);
  }
  assert.deepEqual(attempts, samples.flatMap(sample => [sample, sample]));
});

test("claim storage failure fails closed without disclosing details or contacting the provider", async () => {
  const attempts = [];
  const handler = createPilotDesk(async sample => {
    attempts.push(sample);
    throw Error("provider-internal mock-key");
  });
  const result = await run("sales-ar", { handler });
  assert.equal(result.status, 503);
  assert.deepEqual(result.calls, []);
  assert.deepEqual(attempts, ["sales-ar"]);
});
