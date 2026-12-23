import { markingCodes } from "./enquiry.mjs";
import { siteTTL } from "./sell.mjs";

const endpoint = "/.netlify/functions/sales-adviser";
const money = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 2 });
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", hour: "2-digit", minute: "2-digit" });
const digits = value => value.trim().replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) & 15));
const positive = value => Number.isSafeInteger(value) && value > 0;

// A local reply for one reviewed product. No free text, customer record or send action.
export function followUp(quote, index, purpose, now=Date.now()) {
  if (!quote || !Number.isSafeInteger(now) || !Number.isSafeInteger(quote.until) ||
      now >= quote.until || quote.until-now > siteTTL || !Array.isArray(quote.options) ||
      !Number.isInteger(index) || index<0 || index>=quote.options.length ||
      !["dubai","sharjah"].includes(quote.city) || !["en","ar"].includes(quote.lang) ||
      !["interest","availability","fitting"].includes(purpose)) return "";
  const row=quote.options[index];
  if (!row || typeof row.title!=="string" || !row.title.trim() || !positive(quote.qty) ||
      quote.qty>4 || !positive(row.unitFils) || !positive(row.totalFils) ||
      row.unitFils*quote.qty!==row.totalFils) return "";
  const ar=quote.lang==="ar";
  const place=quote.city==="dubai" ? (ar?"دبي":"Dubai") : (ar?"الشارقة":"Sharjah");
  const label=row.title+(row.year&&!row.title.includes(String(row.year))?" · "+row.year:"");
  if (purpose==="fitting") return ar
    ? "بالنسبة لـ "+label+"، شو نوع السيارة وموديلها وسنة الصنع؟ عشان فريقنا في "+place+" يراجع التوافق ورسوم التركيب قبل ما نحدد موعد."
    : "For "+label+", what’s the make, model and year of your vehicle? Our "+place+" team can check compatibility and fitting charges before arranging a time.";
  if (purpose==="availability") return ar
    ? "تبغي فريقنا في "+place+" يتأكد لك من توفر العدد المطلوب ("+quote.qty+") والسعر الحالي لـ "+label+"؟"
    : "Would you like our "+place+" team to check the current price and availability of "+label+" (quantity "+quote.qty+")?";
  return ar
    ? "مرحباً، معك فريق خالد أمين في "+place+". بخصوص "+label+"، حاب نراجع هالخيار أو نقارن لك بديل ضمن ميزانيتك؟"
    : "Hi, this is the Khalid Amin team in "+place+". Is "+label+" still of interest, or would you like us to compare another option within your budget?";
}

async function request(input) {
  const headers = { "x-kat": "sales-adviser" };
  if (input) headers["Content-Type"] = "application/json";
  const response = await fetch(endpoint, {
    method: input ? "POST" : "GET", headers, body: input ? JSON.stringify(input) : undefined,
    cache: "no-store", redirect: "error", credentials: "same-origin", signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) {
    throw Error("Unavailable");
  }
  return response.json();
}

export function mountAdviser(el, city, openCRM) {
  if (!["dubai", "sharjah"].includes(city)) throw Error("Unknown branch");
  el.classList.add("sa");
  // Static markup only. Catalogue values and replies are always plain text.
  el.innerHTML = `
    <details class="sd-card">
      <summary><strong>Sales adviser</strong><span>Compare options and draft a reply</span></summary>
      <div class="sa-fields">
        <label>Product<select id="sa-kind"><option value="tyre">Tyres</option><option value="rim">Rims</option></select></label>
        <label><span id="sa-spec">Tyre size</span><input id="sa-size" placeholder="225/40R19" required maxlength="20" autocomplete="off" spellcheck="false"></label>
        <label>Units<select id="sa-qty"><option>1</option><option>2</option><option>3</option><option selected>4</option></select></label>
        <label>Total budget (AED)<input id="sa-budget" inputmode="numeric" maxlength="6" placeholder="No limit" autocomplete="off"></label>
        <label>Brand<input id="sa-brand" maxlength="32" placeholder="Any brand" autocomplete="off" spellcheck="false"></label>
        <label>Load &amp; speed<input id="sa-rating" maxlength="10" placeholder="e.g. 93Y" autocomplete="off" spellcheck="false"></label>
        <label>Required marks<input id="sa-code" list="sa-marks" placeholder="e.g. PZ4 XL N1" maxlength="24" autocomplete="off" spellcheck="false"><datalist id="sa-marks"><option>P7</option><option>PZ4</option><option>N0</option><option>N1</option><option>N2</option><option>N3</option><option>N4</option><option>N5</option><option>N6</option><option>N7</option><option>N8</option><option>N9</option><option>MO</option><option>MO0</option><option>MO1</option><option>XL</option><option>RFT</option><option>AO</option><option>LR</option></datalist></label>
        <label>Production year<input id="sa-year" inputmode="numeric" maxlength="4" placeholder="Any year" autocomplete="off"></label>
        <label>Priority<select id="sa-pref"><option value="compare">Compare</option><option value="value">Lowest price</option><option value="newest">Newest year</option></select></label>
        <label>Reply language<select id="sa-lang"><option value="en">English</option><option value="ar">Arabic</option></select></label>
      </div>
      <div class="sa-actions">
        <button type="button" class="sd-primary" id="sa-check">Check options · Free</button>
        <button type="button" id="sa-ai" disabled>Draft with AI · 1 request</button>
        <span id="sa-quota"></span>
      </div>
      <p class="sa-note">Enter product details only. Separate required marks with spaces. All must match. The AI button shares buying criteria and public listings with OpenAI. Nothing is sent to customers.</p>
      <p id="sa-status" role="status"></p>
      <div id="sa-result" hidden>
        <span class="sv-label" id="sa-caption"></span>
        <ul id="sa-options"></ul>
        <p id="sa-draft"></p>
        <p class="sa-note">Website estimates expire in 5 minutes. Confirm availability, fitment and fees with the branch.</p>
        <section id="sa-followup" hidden aria-label="Follow-up draft">
          <span class="sv-label">Follow-up · Staff review</span>
          <div class="sa-fields">
            <label>Quoted product<select id="sa-pick"></select></label>
            <label>Next step<select id="sa-next">
              <option value="interest">Check interest</option>
              <option value="availability">Offer a stock check</option>
              <option value="fitting">Ask for vehicle details</option>
            </select></label>
            <button type="button" id="sa-follow">Draft follow-up · Free</button>
          </div>
          <button type="button" id="sa-transfer">Review in CRM</button>
          <p id="sa-follow-draft" role="status"></p>
          <p class="sa-note">Draft only. Review customer consent and any opt-out first. No contact details are saved or messages sent.</p>
        </section>
      </div>
    </details>`;
  const get = id => el.querySelector("#sa-" + id);
  const details = el.querySelector("details");
  const kind = get("kind"), size = get("size"), rating = get("rating");
  const check = get("check"), ai = get("ai"), result = get("result"), status = get("status");
  const pick=get("pick"), next=get("next"), follow=get("follow"), reply=get("follow-draft");
  const transfer=get("transfer");
  transfer.hidden=typeof openCRM!=="function";
  let quote=null, refreshTimer;
  let version = 0, quotaVersion = 0, busy = false, available = false, expiry, expiresAt = 0;
  function controls() {
    check.disabled = busy;
    ai.disabled = busy || !available;
    el.setAttribute("aria-busy", String(busy));
  }
  function quota(data) {
    available = data?.enabled === true && positive(data.remaining);
    get("quota").textContent = available ? data.remaining + (data.remaining === 1 ? " AI request" : " AI requests") +
      " left across both branches" : "AI unavailable · Free check available";
    controls();
  }
  async function refreshQuota() {
    const before = ++quotaVersion;
    const data = await request().catch(() => null);
    if (before === quotaVersion && !busy) quota(data);
  }
  function refreshOnReturn() {
    expire();
    clearTimeout(refreshTimer);
    if(!document.hidden && details.open && !busy && navigator.onLine) {
      refreshTimer=setTimeout(()=>{if(details.open && !busy)refreshQuota();},120);
    }
  }
  function clear(message = "") {
    version++;
    clearTimeout(expiry);
    expiresAt = 0;
    result.hidden = true;
    quote=null;
    get("followup").hidden=true;
    pick.replaceChildren();
    next.value="interest";
    reply.textContent="";
    get("draft").textContent = "";
    get("options").replaceChildren();
    status.textContent = message;
  }
  function changed() {
    clear();
    const rim = kind.value === "rim";
    get("spec").textContent = rim ? "Diameter or size (in)" : "Tyre size";
    size.placeholder = rim ? "24 or 24x10" : "225/40R19";
    rating.parentElement.hidden = rim;
    get("code").parentElement.hidden = get("year").parentElement.hidden = rim;
    if (rim) rating.value = get("code").value = get("year").value = "";
  }
  function expire() {
    if (expiresAt && Date.now() >= expiresAt) clear("Estimate expired. Check the options again.");
  }
  function show(data, input) {
    const stamp = Date.parse(data.asOf), now = Date.now();
    if (!Number.isFinite(stamp) || stamp > now + 60_000 || now - stamp >= siteTTL || !navigator.onLine ||
        !Array.isArray(data.options) || !["ai", "rules"].includes(data.mode) || typeof data.draft !== "string") throw Error();
    const items = data.options.map(row => {
      if (typeof row.title !== "string" || !positive(row.unitFils) || !positive(row.totalFils) ||
          row.totalFils !== row.unitFils * input.qty || (input.budget && row.totalFils > input.budget * 100)) throw Error();
      const item = document.createElement("li"), name = document.createElement("span"), price = document.createElement("strong");
      name.textContent = row.title;
      price.textContent = "AED " + money.format(row.totalFils / 100) + " for " + input.qty;
      item.append(name, price);
      return item;
    });
    status.textContent = data.notice || (items.length ? "" : "No verified match. Review the size and budget.");
    if (!items.length && !data.draft) return;
    get("options").replaceChildren(...items);
    const draft = get("draft");
    draft.lang = input.lang;
    draft.dir = input.lang === "ar" ? "rtl" : "ltr";
    draft.textContent = data.draft;
    const source = data.mode === "ai" ? "AI-assisted draft" : "Catalogue check";
    get("caption").textContent = source + " · " + (city === "dubai" ? "Dubai" : "Sharjah") + " · " + clock.format(stamp) + " UAE";
    expiresAt = Math.min(now, stamp) + siteTTL;
    if(items.length) {
      quote={city,kind:input.kind,spec:input.size,qty:input.qty,lang:input.lang,options:data.options,until:expiresAt};
      if(items.length>1)pick.add(new Option("Select a product",""));
      data.options.forEach((r,i)=>pick.add(new Option(r.title+" · AED "+money.format(r.totalFils/100),String(i))));
      transfer.disabled=follow.disabled=pick.value==="";
      get("followup").hidden=false;
    }
    expiry = setTimeout(expire, expiresAt - now + 1);
    result.hidden = false;
  }
  async function run(useAI) {
    if (busy || !details.open || (useAI && !available)) return;
    clear();
    const rawBudget = digits(get("budget").value);
    const year = digits(get("year").value);
    if (year && !/^(?:199|20\d)\d$/.test(year)) {
      status.textContent = "Enter the four-digit production year or leave it empty.";
      return get("year").focus();
    }
    const codes=markingCodes(get("code").value);
    if(!codes) {
      status.textContent = "Use one model (P7 or PZ4), one OE code (N0–N9, MO, MO0, MO1, AO or LR), XL or RFT, separated by spaces.";
      return get("code").focus();
    }
    const input = { city, code:codes.join(" "), year:year?Number(year):null, kind: kind.value, size: digits(size.value).toUpperCase(),
      brand: get("brand").value.trim(), rating: digits(rating.value).toUpperCase(), qty: Number(get("qty").value),
      budget: rawBudget ? Number(rawBudget) : null, lang: get("lang").value, preference: get("pref").value, useAI };
    if (!size.reportValidity()) return;
    if (!(input.kind === "rim" ? /^\d{2}(?:[X×]\d{1,2}(?:\.\d)?)?$/ : /^(?:(?:HL|LT|P)\s*)?\d{3}\s*[\/-]\s*\d{2}\s*(?:Z?R|[\/-])\s*\d{2}$/).test(input.size)) {
      status.textContent = "Enter the size in the format shown, e.g. " + size.placeholder + ".";
      return size.focus();
    }
    if (rawBudget && (!/^\d+$/.test(rawBudget) || !positive(input.budget) || input.budget>100000)) {
      status.textContent = "Enter a whole amount from AED 1 to 100,000 or leave the budget empty.";
      return get("budget").focus();
    }
    if (input.rating && !/^(?:\d{2,3}(?:\/\d{2,3})?(?:[A-Z]|\(Y\))|\(\d{2,3}Y\))$/.test(input.rating)) {
      status.textContent = "Enter a load and speed rating such as 93Y.";
      return rating.focus();
    }
    if (input.brand && (!/^[A-Za-z0-9][A-Za-z0-9 .&-]*$/.test(input.brand) || input.brand.replace(/\D/g, "").length > 4)) {
      status.textContent = "Use the English brand name on the listing.";
      return get("brand").focus();
    }
    // Keep the CRM handoff consistent with the option actually checked.
    input.size=input.size.replace(/\s+/g,"").replace("×","X")
      .replace(/^((?:HL|LT|P)?\d{3})-(\d{2})/,"$1/$2")
      .replace(/(\/\d{2})[\/-](\d{2})$/,"$1R$2");
    if (!navigator.onLine) return clear("Offline. Reconnect and check again.");
    const current = version;
    quotaVersion++;
    busy = true;
    controls();
    status.textContent = useAI ? "Checking the catalogue and preparing a draft…" : "Checking website prices…";
    try {
      const data = await request(input);
      quota(data);
      if (version === current) show(data, input);
    } catch {
      if (version === current) clear("Unable to verify this request. Check the details and staff sign-in.");
      if (useAI) quota(null);
    } finally {
      busy = false;
      controls();
    }
  }
  details.addEventListener("toggle", () => {
    if (details.open) refreshQuota();
    else clear();
  });
  kind.addEventListener("change", () => { size.value = ""; });
  const criteria=details.querySelector(".sa-fields");
  criteria.addEventListener("input", changed);
  criteria.addEventListener("change", e => { if (e.target.tagName === "SELECT") changed(); });
  for(const element of [pick,next]) element.addEventListener("change",()=>{
    reply.textContent="";
    transfer.disabled=follow.disabled=pick.value==="";
  });
  transfer.addEventListener("click",()=>{
    expire();
    if(!quote || typeof openCRM!=="function" || !navigator.onLine || !details.open || result.hidden || pick.value==="")return;
    const row=quote.options[Number(pick.value)];
    if(row)openCRM({title:row.title,slug:row.slug,totalFils:row.totalFils,qty:quote.qty,
      kind:quote.kind,lang:quote.lang,spec:quote.spec});
  });
  follow.addEventListener("click",()=>{
    expire();
    if(!quote || !navigator.onLine || !details.open || result.hidden || pick.value==="")return;
    reply.dir=quote.lang==="ar"?"rtl":"ltr";
    reply.lang=quote.lang;
    reply.textContent=followUp(quote,Number(pick.value),next.value);
  });
  // A new message, including a request to stop contact, invalidates any old reply.
  el.closest("#sd-stock")?.querySelector("#sv-enquiry")?.addEventListener("input",()=>clear());
  details.addEventListener("keydown", e => {
    if (e.target.tagName === "INPUT" && e.key === "Enter" && !e.isComposing) run(false);
  });
  check.addEventListener("click", () => run(false));
  ai.addEventListener("click", () => run(true));
  window.addEventListener("offline", () => clear("Offline. Reconnect and check again."));
  window.addEventListener("pagehide", () => { details.open = false; clear(); });
  window.addEventListener("focus", refreshOnReturn);
  window.addEventListener("online", refreshOnReturn);
  document.addEventListener("visibilitychange", refreshOnReturn);
  return ({size: tyreSize, qty, lang, kind: product="tyre", code="", rating: load="", year=null, brand="", budget=null}) => {
    kind.value = product;
    size.value = tyreSize;
    get("qty").value = String(qty);
    get("lang").value = lang === "ar" ? "ar" : "en";
    get("brand").value = brand;
    get("budget").value = budget??"";
    get("year").value = year??"";
    get("code").value = code;
    rating.value = load;
    get("pref").value = "compare";
    changed();
    details.open = true;
    size.focus();
  };
}
