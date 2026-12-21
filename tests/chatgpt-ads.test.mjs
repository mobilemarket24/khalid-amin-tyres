import test from "node:test";
import assert from "node:assert/strict";
import { setupChatGPTAds, measureSavedLead, measureContact, bindPaidOrder } from "../src/utils/chatgptAds.ts";

const nodes = [];
const node = () => ({
  append(...els){ nodes.push(...els); },
  setAttribute(){}, focus(){},
});
const state = new Map();
globalThis.localStorage = {
  getItem: k => state.get(k) ?? null,
  setItem: (k,v) => state.set(k,v),
  removeItem: k => state.delete(k)
};
const origin = "https://khalidamintyres.com";
const pathname = "/ar/products/tyre-1/";
globalThis.location = { origin, pathname:"/admin/orders/", href:origin+pathname+"?oppref=example" };
globalThis.document = {
  documentElement: {lang:"ar"}, body:node(), head:node(), createElement:node, querySelector:()=>null,
  cookie:"__obref=abc; other=private",
};
const events = [];
globalThis.window = {addEventListener(){},oaiq:(...args)=>events.push(args)};
const calls = [];
const invoke = async (method,body)=>{
  calls.push([method,body]);
  if (method==="kat_ads_config") return {paid:true,pixel:"example_123"};
};
test("consent, contact, unique lead and private payment binding are separate",async()=>{
  await setupChatGPTAds(invoke);
  assert.equal(calls.length,0);
  globalThis.location.pathname=pathname;
  await setupChatGPTAds(invoke);
  await setupChatGPTAds(invoke);
  assert.equal(calls.length,1);
  const no=nodes.find(n=>n.textContent==="رفض");
  const yes=nodes.find(n=>n.textContent==="سماح");
  const proof="c".repeat(64);
  measureContact("phone_click");
  measureSavedLead("before-consent");
  bindPaidOrder(proof);
  no.onclick();
  assert.equal(events.length,0);
  assert.equal(calls.length,1);
  yes.onclick();
  document.cookie="__obref=abc; other=private";
  measureSavedLead("private-reference");
  measureSavedLead("private-reference");
  measureContact("whatsapp_click");
  measureContact("phone_click");
  bindPaidOrder(proof);
  await Promise.resolve();
  assert.deepEqual(events.filter(e=>e[0]==="measure").map(e=>e[1]),
    ["page_viewed","lead_created","custom","custom"]);
  assert.ok(events.filter(e=>e[0]==="measure").every(e=>e[3].opt_out));
  assert.ok(!JSON.stringify(events).includes("private"));
  assert.ok(!JSON.stringify(events).includes(proof));
  const [method,body]=calls.at(-1);
  assert.equal(method,"kat_ads_bind_order");
  assert.deepEqual(body,{p_path:pathname,p_oppref:"example",p_obref:"abc",p_proof:proof,p_revoke:body.p_revoke});
  assert.match(body.p_revoke,/^[a-f0-9]{64}$/);
  no.onclick();
  assert.deepEqual(calls.at(-1),["kat_ads_revoke",{p_revoke:body.p_revoke}]);
  measureSavedLead("denied");
  bindPaidOrder(proof);
  assert.deepEqual(events.at(-1),["consent",false]);
  assert.equal(calls.length,3);
});
