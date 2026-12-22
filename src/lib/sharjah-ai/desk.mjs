import { salesDraft } from "./sales.mjs";
import { seoDraft } from "./seo.mjs";
import { optionsFor } from "./catalogue.mjs";
import { sharjahPaths } from "./search.mjs";

export const examples = [
  ["en","I need 4 tyres 275/60R20 fitted in Al Majaz."],
  ["ar","أحتاج ٤ إطارات ٢٧٥/٦٠R٢٠"],
  ["en","Wheel alignment for my Patrol"],
  ["en","Please stop sending me offers."]
];
const demo = {
  label:"Synthetic example", from:"2026-01-01", to:"2026-01-28",
  report:{total_rows:1, data:[{
    page:"https://khalidamintyres.com/wheel-alignment-sharjah/",
    country:"United Arab Emirates",search_type:"web",impressions:80,clicks:0,position:15
  }]}
};
const el = (tag, value, cls) => {
  const n = document.createElement(tag);
  if (value !== undefined) n.textContent = value;
  if (cls) n.className = cls;
  return n;
};
function localized(tag, value, lang, cls) {
  const n = el(tag,value,cls);
  n.lang = lang;
  n.dir = lang === "ar" ? "rtl" : "ltr";
  return n;
}
const money = fils => "AED " + (fils/100).toLocaleString("en-AE",{maximumFractionDigits:2});
const mode = (value,used) => value === "manual" ? "Staff only" : value === "model" ? "API assisted" : used ? "Local fallback" : "Local draft";
const tag = value => el("span",value,"sd-tag");
function copyButton(text) {
  const button = el("button","Copy draft");
  button.onclick = async () => {
    try { await navigator.clipboard.writeText(text); button.textContent = "Copied"; }
    catch { button.textContent = "Select text to copy"; }
    setTimeout(() => { button.textContent = "Copy draft"; },2400);
  };
  return button;
}

export function mountDesk(root, {catalogue=[], snapshot=demo, request=undefined, catalogueNote=""}={}) {
  const get = id => root.querySelector("#sd-"+id);
  const message = get("message"), language = get("language");
  const products = get("products"), sales = get("sales-result"), seo = get("seo-result");
  const target = get("target"), from = get("from"), to = get("to"), file = get("file");
  const footer = get("footer").textContent;
  const versions = {sales:0,seo:0};
  let report, upload=0, busy=false;
  function clear(task, label) {
    versions[task]++;
    if (task === "sales") {
      products.hidden = true;
      products.replaceChildren();
    }
    (task === "sales" ? sales : seo).replaceChildren(el("p",label,"sd-placeholder"));
  }
  function select(task) {
    for (const name of ["sales","seo"]) {
      get(name).hidden = name !== task;
      get(name+"-tab").setAttribute("aria-pressed",String(name === task));
    }
  }
  function renderSales(result, lang, used) {
    const head = el("div",undefined,"sd-head");
    head.append(el("h2",result.draft ? "Suggested reply" : "Manual review"),tag(mode(result.mode,used)));
    const meta = el("div",undefined,"sd-tags");
    meta.append(tag(result.intent.replaceAll("_"," ").toUpperCase()));
    if (result.size) meta.append(tag(result.size));
    if (result.quantity) meta.append(tag("Qty "+result.quantity));
    sales.replaceChildren(head,meta);
    if (result.draft) sales.append(localized("p",result.draft,lang,"sd-quote"));
    sales.append(el("p",result.action,"sd-action"));
    if (result.draft) sales.append(copyButton(result.draft));
    if (!result.draft || result.intent !== "tyre" || !result.size) return;
    const options = optionsFor(catalogue,result);
    const top = el("div",undefined,"sd-head");
    top.append(el("h2","Sharjah listings · "+result.size),tag(options.length+" size matches"));
    products.hidden = false;
    products.replaceChildren(top);
    if (!options.length) {
      products.append(el("p","No matching listing in this catalogue. Ask staff to check availability."));
      return;
    }
    products.append(el("p","Staff estimates only. Confirm the exact marking, vehicle fit, stock, final price and fitting fees before quoting.","sd-action"));
    for (const row of options) {
      const listing = el("div",undefined,"sd-listing");
      const name = el("div",row.title,"sd-product");
      name.append(el("small",[row.rating,row.year].filter(Boolean).join(" · ")));
      const price = el("div",money(row.fils));
      price.append(el("small","Per tyre"));
      const total = el("div",row.totalFils ? money(row.totalFils) : "Check quantity");
      total.append(el("small",row.totalFils ? "For "+result.quantity : "Staff review"));
      listing.append(name,price,total);
      products.append(listing);
    }
    products.append(el("p",catalogueNote || "Source · Published catalogue at the last build. Physical stock is unverified."));
  }
  function renderSEO(result, used) {
    const row = result.rows.find(r => r.path === result.target);
    const card = el("div",undefined,"sd-card");
    const head = el("div",undefined,"sd-head");
    head.append(el("h2","Priority review"),tag(mode(result.mode,used)));
    card.append(head,el("p",result.target,"sd-path"));
    const metrics = el("div",undefined,"sd-metrics");
    for (const [label,value] of [["Impressions",row?.impressions],["Clicks",row?.clicks],["CTR",row?.ctrPercent == null ? null : row.ctrPercent+"%"],["Avg. position",row?.position]]) {
      const cell = el("div");
      cell.append(el("p",label),el("strong",value ?? "—"));
      metrics.append(cell);
    }
    card.append(metrics,el("p",result.action,"sd-action"));
    const totals = result.pageTotals;
    card.append(el("p","UAE Web · "+result.rows.length+" of "+sharjahPaths.length+" tracked URLs returned · "+totals.impressions.toLocaleString("en")+" page impressions · "+totals.clicks+(totals.clicks===1 ? " click" : " clicks")));
    const pages = el("details");
    pages.append(el("summary","Inspect all tracked pages"));
    for (const item of result.rows) {
      const btn = el("button",item.path+" · "+item.impressions+" impressions · "+item.clicks+(item.clicks===1 ? " click" : " clicks"));
      btn.onclick = () => { target.value = item.path; run("seo"); };
      const line = el("div");
      line.append(btn);
      pages.append(line);
    }
    if (result.missing.length) {
      pages.append(el("p","No row returned. This does not establish zero demand or an indexing issue."));
      for (const path of result.missing) pages.append(el("p",path));
    }
    card.append(pages);
    const pair = el("div",undefined,"sd-grid");
    pair.style.marginTop = "16px";
    for (const lang of ["en","ar"]) {
      const box = el("div",undefined,"sd-card"), copy = result[lang];
      const top = el("div",undefined,"sd-head");
      top.append(el("h2",lang === "ar" ? "Arabic" : "English"),copyButton([copy.title,copy.description,copy.cta].join("\n\n")));
      box.append(top);
      for (const [key,label] of [["title","Page title"],["description","Meta description"],["cta","Call to action"]]) {
        const count = key === "cta" ? "" : " · "+copy[key].length;
        box.append(el("p",label+count,"sd-kicker"+(result.focus === key ? " sd-focus" : "")),
          localized("p",copy[key],lang,"sd-field"+(key === "title" ? " sd-title" : "")));
      }
      pair.append(box);
    }
    seo.replaceChildren(card,pair);
  }
  async function run(task, api=false) {
    if (api && (busy || !request)) return;
    clear(task,"Preparing draft…");
    const version = versions[task];
    const input = task === "sales" ? {message:message.value,language:language.value} :
      {report,from:from.value,to:to.value,...(target.value && {target:target.value})};
    try {
      if (api) {
        busy = true;
        get("check").disabled = get("sales-ai").disabled = get("seo-ai").disabled = true;
      }
      const local = await (task === "sales" ? salesDraft(input) : seoDraft(input));
      let result = local;
      if (versions[task] !== version) return;
      if (api && local.mode !== "manual") {
        let duplicate = false;
        try { result = await request(task,input); }
        catch (err) { result = local; duplicate = err?.message === "Sample already used"; }
        get("mode").textContent = duplicate ? "Sample already used · local draft" :
          result.mode === "model" ? "Last API request · assisted" :
          result.mode === "manual" ? "Last request · staff review" : "Last API request · local fallback";
      }
      if (versions[task] !== version) return;
      if (task === "sales") renderSales(result,input.language,api);
      else renderSEO(result,api);
    } catch {
      if (versions[task] === version) clear(task, task === "sales" ?
        "Enter a short enquiry to prepare a reply." : "Check the report and dates. Use up to 12 distinct Sharjah page rows for a period of up to 366 days.");
    } finally {
      if (api) {
        busy = false;
        get("check").disabled = get("sales-ai").disabled = get("seo-ai").disabled = false;
      }
    }
  }

  for (const task of ["sales","seo"]) {
    get(task+"-tab").onclick = () => select(task);
    get(task+"-run").onclick = () => run(task);
    get(task+"-ai").onclick = () => run(task,true);
  }
  if (request) {
    get("check").hidden = false;
    get("check").onclick = async () => {
      get("check").disabled = true;
      get("sales-ai").hidden = get("seo-ai").hidden = true;
      let status;
      try { status = (await request("status")).enabled; } catch { /* stays local */ }
      const enabled = status === true;
      get("mode").textContent = enabled ? "API configured · model untested" :
        status === false ? "Server verified · API off" : "Server unavailable · local mode";
      get("sales-ai").hidden = get("seo-ai").hidden = !enabled;
      get("footer").textContent = footer + (enabled ?
        " Use API may incur charges. The model receives only sales labels or selected page metrics and wording options." :
        " Local drafts are available. No model request was made by this check.");
      get("check").disabled = false;
    };
  } else {
    get("mode").textContent = "Offline preview";
    get("note").textContent = "Private preview. No messages, bookings or website changes.";
    get("footer").textContent = "Private · Local rules only. Drafts stay in this window. No connection to WhatsApp or the API.";
  }
  function sample(index) {
    [language.value,message.value] = examples[index];
    run("sales");
  }
  for (const button of root.querySelectorAll("[data-example]")) button.onclick = () => sample(Number(button.dataset.example));
  const changed = () => clear("sales","Prepare a reply to review this enquiry.");
  message.oninput = language.onchange = changed;
  get("clear").onclick = () => { message.value = ""; changed(); message.focus(); };
  for (const path of sharjahPaths) target.add(new Option(path,path));
  function reset() {
    upload++;
    file.value = "";
    from.value = snapshot.from;
    to.value = snapshot.to;
    from.readOnly = to.readOnly = true;
    report = snapshot.report;
    get("source").textContent = snapshot.label;
    target.value = "";
    run("seo");
  }
  get("reset").onclick = reset;
  target.onchange = () => run("seo");
  from.oninput = to.oninput = () => clear("seo","Review the page again after changing dates.");
  file.onchange = async () => {
    const token = ++upload;
    const selected = file.files?.[0];
    if (!selected) return reset();
    report = undefined;
    get("source").textContent = "Import pending";
    clear("seo","Checking file…");
    try {
      if (selected.size > 32768) throw Error("size");
      const {data,total_rows} = JSON.parse(await selected.text());
      const next = {data,total_rows};
      await seoDraft({report:next,from:snapshot.from,to:snapshot.to});
      if (token !== upload) return;
      report = next;
      from.readOnly = to.readOnly = false;
      from.value = to.value = "";
      target.value = "";
      get("source").textContent = "Imported UAE Web";
      clear("seo","Set both dates for the imported report, then review the page.");
    } catch {
      if (token !== upload) return;
      get("source").textContent = "Import failed";
      clear("seo","Invalid report. Check page URLs, fields, totals and file size or restore the initial report.");
    }
  };
  sample(0);
  reset();
}
