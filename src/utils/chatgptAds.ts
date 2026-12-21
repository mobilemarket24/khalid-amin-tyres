// Public storefront only. No SDK request until the visitor explicitly opts in.
// The sales worker, never this browser, reports a confirmed payment.
type Measure = (...args: unknown[]) => void;
type Consent = "yes" | "no";
type Settings = { pixel: string; paid: boolean };
type Rpc = (method: string, body: Record<string, string|null>) => Promise<unknown>;
const key = "kat:chatgpt:consent:v1";
const revokeKey = "kat:chatgpt:withdraw:v1";
const pendingKey = "kat:chatgpt:pending:v1";
const safeToken = /^[a-f0-9]{64}$/;
const seen = new Set<string>();
let active = false;
let installed = false;
let initialized = false;
let pageSent = false;
let paid = false;
let rpc: Rpc;
let settings: Settings;

function read(k: string) {
  try { return localStorage.getItem(k); } catch { return null; }
}
function store(k: string, value: string) {
  try { localStorage.setItem(k, value); return read(k) === value; } catch { return false; }
}
function queue() {
  const w = window as Window & { oaiq?: Measure };
  if (!w.oaiq) {
    const q = Object.assign(function () { q.q.push(arguments); }, {q: [] as IArguments[]});
    w.oaiq = q;
    const js = document.createElement("script");
    js.async = true;
    js.src = "https://bzrcdn.openai.com/sdk/oaiq.min.js";
    document.head.append(js);
  }
  return w.oaiq;
}
function track(name: string, type: string, extra: Record<string,string> = {}) {
  if (!active || read(key) !== "yes") return;
  try { queue()("measure", name, {type}, {opt_out:true, ...extra}); } catch { /* Optional. */ }
}
export function measureContact(name: "phone_click" | "whatsapp_click") {
  track("custom", "custom", {custom_event_name:name});
}
export function measureSavedLead(reference?: string) {
  if (!active || (reference && seen.has(reference))) return;
  if (reference) seen.add(reference); // in memory only, never sent to the Pixel
  track("lead_created", "customer_action");
}
function cookie(name: string) {
  return document.cookie.split(/;\s*/).find(s => s.startsWith(name+"="))?.slice(name.length+1) || null;
}
async function withdraw() {
  const token = read(pendingKey);
  if (!safeToken.test(token || "")) return;
  try {
    await rpc("kat_ads_revoke", {p_revoke: token});
    if (read(pendingKey) === token) localStorage.removeItem(pendingKey);
  } catch { /* Retry on the next visit. */ }
}
// The one-use checkout proof goes only to our own Supabase function, not an ad tag.
export function bindPaidOrder(proof: string) {
  try {
    if (!active || !paid || read(key) !== "yes" || !safeToken.test(proof)) return;
    const path = location.pathname;
    if (!/^\/(ar\/)?(products|offers)\/[a-z0-9-]+\/?$/.test(path)) return;
    let token = read(revokeKey);
    if (!token || !safeToken.test(token)) {
      token = Array.from(crypto.getRandomValues(new Uint8Array(32)), b=>b.toString(16).padStart(2,"0")).join("");
      if (!store(revokeKey, token)) return;
    }
    const click = new URL(location.href).searchParams.get("oppref") || cookie("__oppref");
    const browser = cookie("__obref");
    void rpc("kat_ads_bind_order", {p_proof: proof, p_revoke:token, p_path:path,
      p_oppref: click, p_obref:browser}).then(() => {
      if (read(key) !== "yes" || read(revokeKey) !== token) {
        store(pendingKey,token!);
        void withdraw();
      }
    }).catch(()=>{});
  } catch { /* Do not affect receipt creation, even if storage is blocked. */ }
}
function setConsent(allow: boolean) {
  active = false;
  if (!allow) {
    const token = read(revokeKey);
    if (token && store(pendingKey,token)) {
      try { localStorage.removeItem(revokeKey); } catch { /* restricted storage */ }
      void withdraw();
    }
    try {
      if (initialized) queue()("consent",false);
      for (const name of ["__oppref","__obref"]) {
        document.cookie = name+"=; Path=/; Max-Age=0; Secure; SameSite=Lax";
      }
    } catch { /* An unavailable SDK must not affect the consent control. */ }
    return;
  }
  try {
    const q = queue();
    if (!initialized) {
      q("consent",true);
      q("init",{pixelId:settings.pixel});
      initialized = true;
    } else q("consent",true);
    active = true;
    if (!pageSent) {
      pageSent = true;
      track("page_viewed","contents");
    }
  } catch { active = false; }
}
function preferences() {
  const ar = document.documentElement.lang === "ar";
  const text = (en:string, arabic:string)=>ar ? arabic : en;
  const button = (label:string)=>{
    const el = document.createElement("button");
    el.type = "button";
    el.textContent = label;
    return el;
  };
  const open = button(text("Ad privacy settings", "إعدادات خصوصية الإعلانات"));
  open.id = "kat-ad-settings";
  const panel = document.createElement("section");
  panel.id = "kat-ad-choice";
  panel.setAttribute("aria-label",open.textContent!);
  panel.dir = ar ? "rtl" : "ltr";
  const label = document.createElement("p");
  label.textContent = text(
    "Allow cookies to measure ChatGPT ads? OpenAI receives browser and click IDs, visits, contact clicks, requests and paid order values. Its Pixel may also match hashed contact details from forms. Change your choice in Ad privacy settings.",
    "هل تسمح بملفات تعريف الارتباط لقياس إعلانات ChatGPT؟ تتلقى OpenAI معرّفات المتصفح والنقرات والزيارات ونقرات التواصل والطلبات وقيمة المشتريات المدفوعة. قد تستخدم أداة القياس أيضاً بصمات رقمية لبيانات الاتصال في النماذج للمطابقة. يمكنك تغيير اختيارك في إعدادات خصوصية الإعلانات."
  );
  const no = button(text("Decline","رفض"));
  const yes = button(text("Allow","سماح"));
  let reopened = false;
  const choose = (v:Consent)=>{
    const stored = store(key,v);
    setConsent(stored && v==="yes");
    panel.hidden=true;
    if (reopened) open.focus({preventScroll:true});
  };
  no.onclick=()=>choose("no");
  yes.onclick=()=>choose("yes");
  open.onclick=()=>{reopened=true; panel.hidden=false; no.focus({preventScroll:true});};
  panel.append(label,no,yes);
  panel.hidden=read(key)==="yes" || read(key)==="no";
  (document.querySelector("footer")||document.body).append(open);
  document.body.append(panel);
  window.addEventListener("storage",e=>{
    if(e.key!==key && e.key!==null)return;
    panel.hidden=true;
    setConsent(read(key)==="yes");
  });
  if (read(key)==="yes") setConsent(true);
  else if (read(key)==="no") setConsent(false);
}
export async function setupChatGPTAds(invoke:Rpc) {
  if (installed || !["https://khalidamintyres.com","https://www.khalidamintyres.com"].includes(location.origin)
    || /^\/(ar\/)?(admin|account|dashboard|auth)(\/|$)/i.test(location.pathname)) return;
  installed=true;
  rpc=invoke;
  void withdraw();
  try {
    const config = await rpc("kat_ads_config",{}) as Settings|null;
    if (!config || typeof config.pixel!=="string" || !/^[a-zA-Z0-9_-]{6,128}$/.test(config.pixel)) return;
    settings=config;
    paid=config.paid===true;
    preferences();
  } catch { /* No configuration, no measurement. */ }
}
