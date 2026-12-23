import { parseEnquiry } from "./enquiry.mjs";
import { mountAdviser } from "./adviser-view.mjs";
import { branchDraft } from "./branch-sales.mjs";
import { salesDraft } from "./sales.mjs";
import { productDraft, selectOffers, siteTTL, listingConflict } from "./sell.mjs";


const pageSize = 12;
const dubaiTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dubai", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
});
const formatPrice = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 2 });
const amount = fils => Number.isSafeInteger(fils) && fils > 0 ? "AED " + formatPrice.format(fils / 100) : "";
const count = value => Number.isSafeInteger(value) && value >= 0;
const epoch = value => typeof value === "string" ? Date.parse(value) : NaN;
const stamp = value => Number.isFinite(epoch(value)) ? dubaiTime.format(epoch(value)) : "No timestamp";
const fresh = (value, now, maxAge) => {
  const age = now - epoch(value);
  return age >= -60_000 && age < maxAge;
};
const kinds = { tyre: "Tyre", rim: "Rim", kit: "Tyre kit" };

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function field(label, value, detail, css = "") {
  const item = element("div", "sv-field " + css);
  item.append(element("span", "sv-label", label), element("strong", "", value));
  if (detail) item.append(element("small", "", detail));
  return item;
}

// Display only the estimate supplied by the seller for the requested quantity.
function product(row, qty, showDraft) {
  const item = element("li", "sv-row");
  const name = element("div", "sv-identity");
  const tags = [kinds[row.kind], row.size, row.rating, row.year].filter(Boolean);
  name.append(element("span", "sv-spec", tags.join(" · ")),
    element("h3", "", row.title || [row.brand, row.model].filter(Boolean).join(" ")));
  if (row.sku) name.append(element("small", "", "SKU " + row.sku));

  const unit = row.fourOnly ? "Four rims only" : row.unit === "set" ? "Per set" : row.unit === "check" ? "Check unit" : "Each";
  const price = row.priceConflict || row.unit==="check" || listingConflict(row) ? "" : amount(row.fourOnly ? row.priceFils*4 : row.priceFils);
  const total = row.canQuote === true && price && amount(row.totalFils);
  const reason = row.reason || (total ? "Confirm with staff." : "Staff review required.");
  const quantityLabel = row.unit === "set" ? qty + (qty === 1 ? " set" : " sets") : String(qty);
  item.append(name,
    field("Regular price", row.priceConflict ? "Price conflict" : price || "Check price", unit, price ? "" : "sv-review"),
    field(row.city==="dubai"?"Listed in Dubai":"Listed in Sharjah", count(row.siteQty) ? String(row.siteQty) : "Unknown",
      [String(row.siteStatus || "").replaceAll("_", " "), row.siteUpdated && stamp(row.siteUpdated)].filter(Boolean).join(" · ")),
    field("For " + quantityLabel, total || "Check first", reason, total ? "sv-total sv-line" : "sv-review sv-line"));
  const controls = element("div", "sv-drafts");
  for (const lang of ["en", "ar"]) {
    const button = element("button", "", "Draft " + lang.toUpperCase());
    button.type = "button";
    button.addEventListener("click", () => showDraft(item, row, qty, lang, Boolean(total)));
    controls.append(button);
  }
  name.append(controls);
  return item;
}

export function mountStockDesk(city="sharjah",view="stock",openCRM) {
  if(!["dubai","sharjah"].includes(city))throw Error("Invalid branch");
  const place=city==="dubai"?"Dubai":"Sharjah";
  const desk = document.querySelector(".sd");
  if (!desk || desk.querySelector("#sd-stock")) return;
  const nav = desk.querySelector(".sd-nav");
  const salesTab = desk.querySelector("#sd-sales-tab");
  const seoTab = desk.querySelector("#sd-seo-tab");
  if(salesTab && city==="sharjah")salesTab.textContent = "Sample replies";
  const tab = element("button", "", "Live catalogue");
  tab.type = "button";
  tab.id = "sd-stock-tab";
  tab.setAttribute("aria-controls", "sd-stock");
  nav.prepend(tab);
  const badge = element("span", "sv-badge", "Staff only · Read only");
  desk.querySelector(".sd-top").append(badge);
  const panel = element("section", "sv");
  panel.id = "sd-stock";
  panel.setAttribute("aria-label", "Live catalogue");
  // Static layout only. All retrieved fields use textContent.
  panel.innerHTML = `
    <div class="sd-card sv-card">
      <div class="sv-heading">
        <h2>${place} stock &amp; prices</h2>
        <button type="button" id="sv-refresh">Refresh</button>
      </div>
      <div class="sv-ask">
        <label>Sales enquiry · English or Arabic
          <input type="text" id="sv-enquiry" dir="auto" maxlength="600" placeholder="I need 4 tyres 275/60R20 in ${place}" autocomplete="off" spellcheck="false">
        </label>
        <button class="sd-primary" type="button" id="sv-interpret">Check enquiry</button>
      </div>
      <p class="sv-note" id="sv-guidance" role="status">Local processing only. Leave out contact and payment details.</p>
      <div class="sv-inputs">
        <label>Find a product
          <input id="sv-search" type="search" maxlength="100" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Size, brand, model or SKU">
        </label>
        <label>Product type
          <select id="sv-kind">
            <option value="all">All products</option>
            <option value="tyre">Tyres</option>
            <option value="rim">Rims</option>
            <option value="kit">Tyre kits</option>
          </select>
        </label>
        <label>Quantity
          <select id="sv-qty"><option>1</option><option>2</option><option>3</option><option selected>4</option></select>
        </label>
      </div>
      <div class="sv-bottom">
        <label class="sv-check"><input type="checkbox" id="sv-matched">Enough listed stock</label>
        <div class="sv-sources" id="sv-sources"></div>
      </div>
      <p class="sv-note">Estimates use the ${place} website only. Select the requested quantity or choose 1 for a complete kit. Confirm availability, fitment and fees before quoting. Prices expire after 5 minutes. Times are in UAE local time.</p>
    </div>
    <div class="sv-summary">
      <p role="status" id="sv-count"></p>
      <button type="button" id="sv-reset" hidden>Reset filters</button>
    </div>
    <ul class="sv-items" id="sv-items" aria-label="Product results"></ul>
    <button type="button" id="sv-more" hidden>Show more</button>`;
  nav.after(panel);
  const adviser = element("section");
  panel.prepend(adviser);
  const prefill = mountAdviser(adviser,city,openCRM);
  const get = id => panel.querySelector("#sv-" + id);
  const search = get("search"), kind = get("kind"), quantity = get("qty");
  const enoughOnly = get("matched");
  const sources = get("sources"), list = get("items"), summary = get("count");
  const refresh = get("refresh"), reset = get("reset"), more = get("more");
  let report, controller, expiry, limit = pageSize, hold = false;
  const enquiry = get("enquiry"), guidance = get("guidance");
  const hint = guidance.textContent;
  function release() {
    hold = false;
    guidance.textContent = hint;
    enquiry.value = "";
  }
  enquiry.addEventListener("input", () => {
    hold = Boolean(enquiry.value.trim());
    guidance.textContent = hold ? "Check the enquiry before selecting a product." : hint;
    render();
  });
  enquiry.addEventListener("keydown", e => {
    if(e.key === "Enter" && !e.isComposing) get("interpret").click();
  });
  get("interpret").addEventListener("click", async () => {
    const message = enquiry.value.trim();
    if (!message) { enquiry.focus(); return; }
    const language = /[ء-ي]/.test(message) ? "ar" : "en";
    const result = await branchDraft({language,message,branch:city},salesDraft);
    if (enquiry.value.trim() !== message || panel.hidden) return;
    enquiry.value = "";
    hold = true;
    search.value = "";
    kind.value = "all";
    enoughOnly.checked = false;
    quantity.value = "4";
    const parsed = ["specialist","tyre","rim","unknown"].includes(result.intent) && parseEnquiry(message,city,report?.rows);
    if(parsed) {
      guidance.textContent="Review the extracted filters in the sales adviser before checking prices.";
      prefill(parsed);
      limit=pageSize;
      render();
      return;
    }
    const action = element("span", "", result.action);
    guidance.replaceChildren(action);
    if(result.draft) {
      const draft = element("span", "sv-followup", result.draft);
      draft.dir = "auto";
      draft.lang = language;
      guidance.append(draft);
    }
    // Never turn a partially understood request into a price for the size alone.
    if (result.intent === "tyre" && result.size && result.quantity >= 1 && result.quantity <= 4) {
      guidance.replaceChildren(element("span","","Check the complete request with staff. Filters could not be verified. No price selected."));
      const clarify=element("span","sv-followup",language==="ar"
        ?"ممكن تأكّد المقاس الكامل ورموز الإطار المطلوبة والعدد لكل مقاس؟"
        :"Could you confirm the full size, required tyre markings and quantity for each size?");
      clarify.lang=language;
      clarify.dir="auto";
      guidance.append(clarify);
    } else if(result.quantity > 4) {
      guidance.textContent = "More than four items requested. Verify the full quantity with the branch.";
    }
    limit = pageSize;
    render();
  });

  function clear(message) {
    controller?.abort();
    controller = undefined;
    clearTimeout(expiry);
    report = undefined;
    refresh.disabled = false;
    sources.replaceChildren();
    summary.textContent = message;
    list.replaceChildren();
    more.hidden = true;
  }

  function showDraft(item, row, qty, lang, priced) {
    if (!report || panel.hidden || !list.contains(item)) return;
    list.querySelector(".sv-draft")?.remove();
    const now = Date.now();
    if (!navigator.onLine || !fresh(report.asOf, now, siteTTL)) {
      render();
      return;
    }
    const safe = priced ? row : { ...row, canQuote: false, totalFils: null, priceFils: null };
    const draft = element("div", "sv-draft");
    draft.setAttribute("role", "status");
    const text = element("p", "");
    text.dir = "auto";
    text.lang = lang;
    try {
      const result = productDraft(safe, qty, lang);
      if (typeof result !== "string" || !result.trim()) throw Error();
      text.textContent = result;
    } catch {
      text.lang = "en";
      text.textContent = "Draft unavailable. Check the product and quantity with staff.";
    }
    draft.append(element("span", "sv-label", "Draft only"), text);
    item.append(draft);
  }

  function render() {
    reset.hidden = !hold && !search.value && kind.value === "all" && quantity.value === "4" && !enoughOnly.checked;
    if (!report) return;
    const now = Date.now();
    if (!navigator.onLine || !fresh(report.asOf, now, siteTTL)) {
      clear("Catalogue expired or offline. Reconnect and refresh to check prices.");
      return;
    }
    const qty = Number(quantity.value);
    let rows;
    try {
      rows = hold ? [] : selectOffers(report.rows, { query: search.value.trim(), kind: kind.value, qty });
      if (enoughOnly.checked) rows = rows.filter(row => row.canQuote === true);
    } catch {
      clear("Unable to verify the catalogue. Refresh to try again.");
      return;
    }
    const shown = rows.slice(0, limit);
    sources.replaceChildren(field("Website read", stamp(report.asOf)));
    summary.textContent = hold ? "No quote. Review the enquiry or reset filters." : rows.length
      ? "Showing " + shown.length + " of " + rows.length + (rows.length === 1 ? " match" : " matches") +
        " · " + report.rows.length + (report.rows.length === 1 ? " listing" : " listings")
      : report.rows.length ? "No matches. Check the size or reset the filters." : "No listings returned. Check with the branch.";
    list.replaceChildren(...shown.map(row => product(row, qty, showDraft)));
    more.hidden = shown.length >= rows.length;
    more.textContent = "Show " + Math.min(pageSize, rows.length - shown.length) + " more";
    // Expire in memory, including while the user is looking at the same results.
    clearTimeout(expiry);
    const next = epoch(report.asOf) + siteTTL;
    expiry = setTimeout(render, Math.max(1, next - now + 1));
  }

  async function load() {
    clear("Reading "+place+" catalogue…");
    if (!navigator.onLine) return clear("Offline. Reconnect and refresh to check prices.");
    const current = new AbortController();
    controller = current;
    refresh.disabled = true;
    const timer = setTimeout(() => current.abort(), 18_000);
    try {
      const response = await fetch("/.netlify/functions/"+city+"-stock", {
        method: "GET", credentials: "same-origin", cache: "no-store", redirect: "error",
        headers: { "x-kat": city+"-catalogue" }, signal: current.signal
      });
      if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) throw Error();
      const data = await response.json();
      if (controller !== current) return;
      if (data?.city!==city || !Array.isArray(data.rows) || !data.rows.length || !data.rows.every(row => row?.city===city && Object.hasOwn(kinds, row.kind))) throw Error();
      if (epoch(data.asOf) > Date.now() && fresh(data.asOf, Date.now(), siteTTL)) data.asOf = new Date().toISOString();
      report = data;
      limit = pageSize;
      render();
    } catch {
      if (controller === current) clear("Catalogue unavailable. Check your staff sign-in and refresh.");
    } finally {
      clearTimeout(timer);
      if (controller === current) {
        controller = undefined;
        refresh.disabled = false;
      }
    }
  }

  function filterChanged() { release(); limit = pageSize; render(); }
  search.addEventListener("input", filterChanged);
  kind.addEventListener("change", filterChanged);
  quantity.addEventListener("change", filterChanged);
  enoughOnly.addEventListener("change", filterChanged);
  refresh.addEventListener("click", load);
  reset.addEventListener("click", () => {
    search.value = "";
    kind.value = "all";
    quantity.value = "4";
    enoughOnly.checked = false;
    filterChanged();
    search.focus();
  });
  more.addEventListener("click", () => { limit += pageSize; render(); });
  window.addEventListener("offline", () => clear("Offline. Reconnect and refresh to check prices."));
  window.addEventListener("pagehide", () => { release(); clear("Refresh to check current prices."); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !panel.hidden) render(); });

  const sampleElements = desk.querySelectorAll(".sd-status, #sd-note, #sd-footer");
  function selectLive(active) {
    tab.setAttribute("aria-pressed", String(active));
    panel.hidden = !active;
    badge.hidden = !active;
    for (const node of sampleElements) node.hidden = active || city==="dubai";
    if (!active) {
      enquiry.value = "";
      list.querySelector(".sv-draft")?.remove();
      return;
    }
    for (const button of [salesTab, seoTab].filter(Boolean)) {
      button.setAttribute("aria-pressed", "false");
      desk.querySelector("#" + button.getAttribute("aria-controls")).hidden = true;
    }
    if (report) render();
    else if (!controller) load();
  }
  tab.addEventListener("click", () => selectLive(true));
  for (const button of [salesTab, seoTab].filter(Boolean)) button.addEventListener("click", () => selectLive(false));
  desk.querySelector("#sd-crm-tab")?.addEventListener("click",()=>selectLive(false));
  if(view==="seo") seoTab.click();
  else if(view==="crm") selectLive(false);
  else selectLive(true);
}
