import { assessIdentity, summarizeHealth, prepareIdentityChange } from "./catalogueIdentityHealth.mjs";
import { validGtin } from "./productIdentifiers.mjs";

const esc = v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safeUrl = v => {try{const u=new URL(v);return u.protocol==="https:"?u.href:null;}catch{return null;}};
const has = (v)=>v!==undefined&&v!==null&&v!=="";
const percent = (a,n)=>n?(a/n*100).toFixed(1):"0.0";
const tone = {"brand":"danger","pending":"amber","gtin":"green","mpn":"blue","missing":"muted","review":"danger"};
const stateLabel={"brand":"Brand missing","pending":"Evidence pending","gtin":"GTIN present","mpn":"MPN only","missing":"Identifiers missing","review":"Review required"};
const badge=(s)=>`<span class="kh-status ${tone[s]}"><i></i>${stateLabel[s]}</span>`;
const fieldValue=(v)=>has(v)?esc(v):'<span class="kh-dash">—</span>';
const pTitle=p=>p.title||p.slug;
const labelUnit=u=>u==="set"?"Complete set":"Single item";
const sourceLinks = list => (list||[]).map(s=>{const u=safeUrl(s);return u?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(new URL(u).hostname)} <span aria-hidden="true">↗</span></a>`:"";}).filter(Boolean).join("");
const arrow='<span aria-hidden="true">›</span>';

// mount is shared by the standalone offline preview and the authenticated admin
// route. The preview supplies a memory-only save adapter; no network calls.
export function mountProductSeoHealth(root, {products, references, signatures, candidates, unitFor, styleFor=()=>false, preview=false, snapshotLabel="", saveRecord}){
  let rows=products.map(p=>({...p}));
  const options=p=>({unit:unitFor(p),groupedByStyle:styleFor(p),references,signatures,candidates});
  const entries=()=>rows.map(product=>({product,identity:assessIdentity(product,options(product))}));
  const priorities={review:0,brand:1,pending:2,missing:3,mpn:4,gtin:5};
  let query="",type="all",status="all",brand="all",page=0,selected=rows.find(p=>candidates[p.slug])?.slug??rows[0]?.slug;
  let active="health",locale="en",saving=false,notice="",noticeTone="muted",localSaves=0;
  let editorDirty=false;
  const pageSize=10;
  root.classList.add("kh-root");
  const stats = (s)=>`
    <div class="kh-stats">
      <div class="kh-stat kh-stat-main"><span>Active catalogue</span><strong>${s.total}</strong><small>${s.tyres} tyres / ${s.rims} rims</small></div>
      <button class="kh-stat" data-filter="gtin"><span>GTIN present</span><strong>${s.gtin}<small> / ${s.total}</small></strong><small class="kh-green">${percent(s.gtin,s.total)}% coverage ${arrow}</small></button>
      <button class="kh-stat" data-filter="brand"><span>Manufacturer brand missing</span><strong>${s.total-s.brand}</strong><small class="kh-red">Needs manufacturer evidence ${arrow}</small></button>
      <button class="kh-stat kh-stat-pending" data-filter="pending"><span>GTIN candidates</span><strong>${s.pending}</strong><small class="kh-amber">Awaiting label confirmation ${arrow}</small></button>
    </div>`;
  const metric=(name,n,total,accent)=>`<div class="kh-metric"><div><span>${name}</span><b>${n} / ${total} <small>${percent(n,total)}%</small></b></div><div class="kh-track"><div style="width:${percent(n,total)}%;background:var(--${accent})"></div></div></div>`;
  const header = ()=>`
    <div class="kh-header"><div><p class="kh-breadcrumb">Catalogue <span>/</span> ${active==="health"?"SEO Health":"Product identification"}</p><h1>${active==="health"?"Product SEO Health":"Product Identification"}</h1><p>${active==="health"?"Manufacturer identity coverage for tyres and rims.":"Inspect the exact sale unit and confirm manufacturer evidence."}</p></div>
      <div class="kh-header-side"><span class="kh-safe"><i></i>${preview?"Offline preview":"Identifiers only"}</span><small>${esc(snapshotLabel||"Active catalogue")}</small></div></div>
    <div class="kh-tabs" aria-label="SEO workspace"><button data-tab="health" class="${active==="health"?"active":""}">SEO Health</button><button data-tab="identity" class="${active==="identity"?"active":""}">Product Identification</button></div>`;
  const filtered = all=>all.filter(({product:p,identity:i})=>{
    const search=[p.title,p.slug,p.sku,p.size_display,i.gtin,i.mpn,i.brand,p.brands?.name,i.pending?.gtin].join(" ").toLowerCase();
    return (!query||search.includes(query.toLowerCase().trim()))&&(type==="all"||p.product_type===type)&&(brand==="all"||(brand==="__missing"?i.needsBrand:i.brand===brand))&&(status==="all"||
      status==="brand"&&i.needsBrand||status==="pending"&&i.pending||status==="gtin"&&i.gtin||status==="no-gtin"&&i.needsGtin||status==="no-mpn"&&i.needsMpn||status==="no-sku"&&i.needsSku||status==="missing"&&i.needsGtin&&i.needsMpn||status==="review"&&(i.stale||i.conflicts.length));
  }).sort((a,b)=>priorities[a.identity.state]-priorities[b.identity.state]||pTitle(a.product).localeCompare(pTitle(b.product)));
  function selectOption(value,label,selectedValue){return `<option value="${esc(value)}" ${selectedValue===value?"selected":""}>${esc(label)}</option>`;}
  function renderHealth(){
    const all=entries(),s=summarizeHealth(all);
    const brands=[...new Set(all.map(x=>x.identity.brand).filter(Boolean))].sort();
    root.innerHTML=header()+stats(s)+`
      <div class="kh-overview">
        <section class="kh-panel kh-coverage"><div class="kh-panel-head"><h2>Identifier coverage</h2><span>All active products</span></div>
          ${metric("Manufacturer brand",s.brand,s.total,"green")}${metric("GTIN",s.gtin,s.total,"amber")}${metric("Manufacturer part number",s.mpn,s.total,"blue")}${metric("Shop SKU",s.sku,s.total,"green")}
          <p class="kh-footnote">GTIN coverage is not a Google ranking or rich-result eligibility score.</p>
        </section>
        <section class="kh-panel kh-queue"><div class="kh-panel-head"><h2>Review queue</h2><span>Priority actions</span></div>
          <button data-filter="brand"><span class="kh-queue-mark red">!</span><span><b>Confirm actual manufacturer</b><small>Vehicle style is not a rim brand.</small></span><strong>${s.total-s.brand}</strong>${arrow}</button>
          <button data-filter="pending"><span class="kh-queue-mark amber">?</span><span><b>Match barcode to stock label</b><small>Source-backed leads, not yet confirmed.</small></span><strong>${s.pending}</strong>${arrow}</button>
          <button data-filter="missing"><span class="kh-queue-mark blue">–</span><span><b>Request GTIN or MPN</b><small>Neither identifier is present.</small></span><strong>${s.neither}</strong>${arrow}</button>
          <div class="kh-sets"><span>${s.sets} complete sets</span><small>Never reuse a component barcode for a set.</small></div>
        </section>
      </div>
      <section class="kh-panel kh-table-panel">
        <div class="kh-panel-head kh-table-title"><div><h2>Product catalogue</h2><p>Choose a product to inspect its manufacturer identifiers.</p></div><button class="kh-secondary" id="kh-export">Export filtered CSV <span aria-hidden="true">↓</span></button></div>
        <div class="kh-filters">
          <label class="kh-search"><span aria-hidden="true">⌕</span><input aria-label="Search products" id="kh-query" placeholder="Search product, size, SKU or GTIN…" value="${esc(query)}" autocomplete="off"></label>
          <label><span>Type</span><select id="kh-type" aria-label="Product type">${[["all","All types"],["tyre","Tyres"],["rim","Rims"]].map(x=>selectOption(...x,type)).join("")}</select></label>
          <label><span>Brand</span><select id="kh-brand" aria-label="Manufacturer brand">${selectOption("all","All brands",brand)}${selectOption("__missing","Unknown manufacturer",brand)}${brands.map(b=>selectOption(b,b,brand)).join("")}</select></label>
          <label><span>Identity status</span><select id="kh-status" aria-label="Identity status">${[["all","All statuses"],["brand","Brand missing"],["pending","Evidence pending"],["gtin","GTIN present"],["no-gtin","GTIN missing"],["no-mpn","MPN missing"],["no-sku","SKU missing"],["missing","Neither GTIN nor MPN"],["review","Conflicts or stale"]].map(x=>selectOption(...x,status)).join("")}</select></label>
          <button class="kh-plain" id="kh-reset">Reset</button>
        </div>
        <div id="kh-results"></div>
      </section>
      <footer class="kh-footer"><span><i></i> ${preview?"No connection to live systems. Changes are temporary.":"This page never edits prices or branch availability and never publishes."}</span><span>${preview?"Snapshot: 27 Dec 2026":"Product identifiers only"}</span></footer>`;
    renderTable();
    root.querySelector("#kh-query").addEventListener("input",e=>{query=e.target.value;page=0;renderTable()});
    for(const [id,set] of [["kh-type",v=>type=v],["kh-brand",v=>brand=v],["kh-status",v=>status=v]])root.querySelector("#"+id).addEventListener("change",e=>{set(e.target.value);page=0;renderTable()});
    root.querySelector("#kh-export").addEventListener("click",()=>exportCsv(filtered(entries())));
    root.querySelector("#kh-reset").addEventListener("click",()=>{query="";type=brand=status="all";page=0;renderHealth()});
  }
  function renderTable(){
    const f=filtered(entries()),pages=Math.max(1,Math.ceil(f.length/pageSize));page=Math.min(page,pages-1);
    const shown=f.slice(page*pageSize,(page+1)*pageSize);
    root.querySelector("#kh-results").innerHTML=`<div class="kh-table-scroll"><table class="kh-table"><thead><tr><th>Product / SKU</th><th>Manufacturer</th><th>GTIN</th><th>MPN</th><th>Status</th><th><span class="kh-sr">Inspect</span></th></tr></thead><tbody>${shown.length?shown.map(({product:p,identity:i})=>`<tr><td><b>${esc(pTitle(p))}</b><small>${esc(p.sku||"No SKU")} <span>· ${p.product_type==="rim"?"Rim":"Tyre"} · ${labelUnit(i.unit)}</span></small></td><td>${fieldValue(i.brand)}</td><td class="kh-num">${i.gtin?esc(i.gtin):i.pending?'<span class="kh-amber">Pending</span>':fieldValue(null)}</td><td class="kh-num">${fieldValue(i.mpn)}</td><td>${badge(i.state)}</td><td><button class="kh-inspect" data-inspect="${esc(p.slug)}" aria-label="Inspect ${esc(pTitle(p))}">Inspect ${arrow}</button></td></tr>`).join(""):`<tr><td colspan="6" class="kh-empty">No products match your filters. Try another search or reset filters.</td></tr>`}</tbody></table></div><div class="kh-pagination"><span>${f.length?page*pageSize+1:0}–${Math.min((page+1)*pageSize,f.length)} of ${f.length} products</span><div><button id="kh-prev" ${page===0?"disabled":""}>Previous</button><span>Page ${page+1} / ${pages}</span><button id="kh-next" ${page>=pages-1?"disabled":""}>Next</button></div></div>`;
    root.querySelector("#kh-prev").addEventListener("click",()=>{page--;renderTable()});
    root.querySelector("#kh-next").addEventListener("click",()=>{page++;renderTable()});
  }
  function exportCsv(list){
    const quote=v=>{let s=String(v??"");if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
    const text=[["Product","Slug","Type","Sale unit","Brand","SKU","GTIN","MPN","Status","Pending GTIN"],...list.map(({product:p,identity:i})=>[p.title,p.slug,p.product_type,i.unit,i.brand,p.sku,i.gtin,i.mpn,stateLabel[i.state],i.pending?.gtin])].map(l=>l.map(quote).join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob(["\ufeff",text],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="KAT-product-identifier-review.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function renderEditor(){
    const p=rows.find(x=>x.slug===selected)||rows[0];
    if(!p){root.innerHTML=header()+'<div class="kh-panel">No active products.</div>';return;}
    selected=p.slug;
    const i=assessIdentity(p,options(p));const r=p.merchant_identifiers;
    const displaySource=r?.source||i.legacySource||"";
    root.innerHTML=header()+`
      <div class="kh-select-row"><button class="kh-secondary" data-tab="health">‹ Back to catalogue</button><label>Selected product <select id="kh-product-select" aria-label="Selected product">${rows.map(x=>selectOption(x.slug,pTitle(x),selected)).join("")}</select></label></div>
      <section class="kh-panel kh-product-summary"><div><div class="kh-product-kind">${p.product_type==="rim"?"Rim":"Tyre"} <span>·</span> ${labelUnit(i.unit)}</div><h2>${esc(pTitle(p))}</h2><p>${esc(p.sku||"No SKU")} ${p.size_display?"· "+esc(p.size_display):""} ${p.manufacture_year?"· "+esc(p.manufacture_year):""}</p></div>${badge(i.state)}</section>
      <div class="kh-editor-grid">
        <section class="kh-panel kh-form-panel"><div class="kh-panel-head"><h2>Manufacturer identification</h2><span>Exact variant only</span></div>
          ${i.pending?`<div class="kh-evidence"><div><b>Barcode candidate found</b><strong>${esc(i.pending.gtin)}</strong><small>${esc(i.pending.review)}</small><div class="kh-source-links">${sourceLinks(i.pending.sources)}</div></div><button class="kh-secondary" id="kh-use-candidate">Use candidate</button></div>`:""}
          ${i.needsBrand?`<div class="kh-warning">Actual manufacturer brand is missing. Do not use the vehicle make or design name unless it is the real wheel manufacturer.</div>`:""}
          ${i.unit==="set"?`<div class="kh-warning">This is a complete set. Enter only a manufacturer-assigned identifier for the exact set, not a single component.</div>`:""}
          <form id="kh-ident-form">
            <label class="kh-field">Actual manufacturer brand<input id="kh-manufacturer" maxlength="100" value="${esc(r?.brand||i.brand||"")}" placeholder="Manufacturer, not vehicle style"></label>
            <div class="kh-field-grid"><label class="kh-field">GTIN / EAN / UPC<input id="kh-gtin" inputmode="numeric" maxlength="14" autocomplete="off" value="${esc(r?.gtin||i.gtin||"")}" placeholder="8, 12, 13 or 14 digits"><span id="kh-checksum" role="status"></span></label><label class="kh-field">Manufacturer part number<input id="kh-mpn" maxlength="70" value="${esc(r?.mpn||i.mpn||"")}" placeholder="Exact MPN"></label></div>
            <label class="kh-field">Shop SKU <input readonly value="${esc(p.sku||"Not assigned")}" aria-label="Shop SKU, read only"></label>
            <div class="kh-field-grid"><label class="kh-field">Sale unit<input readonly value="${labelUnit(i.unit)}" aria-label="Sale unit, read only"></label><label class="kh-field">Product size<input readonly value="${esc(p.size_display||"Not recorded")}" aria-label="Product size, read only"></label></div>
            <label class="kh-field">Manufacturer / supplier evidence<input id="kh-source" maxlength="500" value="${esc(displaySource)}" placeholder="Public catalogue URL or stock label reference"><small>Evidence on active products is public. Never enter private invoice, customer or credential details.</small></label>
            <label class="kh-confirm"><input id="kh-confirm" type="checkbox"><span>I have checked the manufacturer or supplier label for this exact variant and sale unit.</span></label>
            <div id="kh-form-note" role="status" class="kh-notice ${noticeTone}">${esc(notice)}</div>
            <div class="kh-actions"><button type="submit" class="kh-primary" ${saving?"disabled":""}>${saving?"Checking…":preview?"Save test draft":"Save identifiers only"}</button><button type="button" class="kh-secondary" id="kh-revert">Reset inputs</button></div>
          </form>
          <p class="kh-footnote">${preview?"Saved drafts only update this session’s preview; reload to discard them.":"Writes only merchant_identifiers. Publishing is a separate administrator action."}</p>
        </section>
        <aside class="kh-editor-aside">
          <section class="kh-panel"><div class="kh-panel-head"><h2>Identity in structured data</h2><span>Identity fields only</span></div>
            <div class="kh-locale"><button data-locale="en" class="${locale==="en"?"active":""}">English</button><button data-locale="ar" class="${locale==="ar"?"active":""}">العربية</button></div>
            <div class="kh-identity-preview" id="kh-identity-values"></div>
            <pre id="kh-schema"></pre><p class="kh-footnote">Both languages use the same manufacturer identifiers. Price and Offer data are not edited here.</p>
          </section>
          <section class="kh-panel kh-protection"><h2>Protected fields</h2><div><span>✓</span> Product price and offers</div><div><span>✓</span> Sharjah & Dubai availability</div><div><span>✓</span> Product URLs and order flow</div><div><span>✓</span> Publishing and indexing</div></section>
        </aside>
      </div>
      <footer class="kh-footer"><span><i></i> ${preview?`${localSaves} test draft saves · no live writes`:"No live publication from this page"}</span><span>${preview?"Snapshot: 27 Dec 2026":"Admin workspace"}</span></footer>`;
    root.querySelector("#kh-product-select").addEventListener("change",e=>{if(!canLeave()){e.target.value=selected;return;} selected=e.target.value;notice="";editorDirty=false;renderEditor()});
    const input=id=>root.querySelector("#"+id);
    const updateChecksum=()=>{const v=input("kh-gtin").value.trim();const text=input("kh-checksum");text.textContent=!v?"Leave blank if unknown.":validGtin(v)?"Format and check digit valid — evidence still required.":"Invalid length or check digit.";text.className=!v?"":validGtin(v)?"kh-green":"kh-red";input("kh-gtin").setAttribute("aria-invalid",String(!!v&&!validGtin(v)))};
    updateChecksum();input("kh-gtin").addEventListener("input",updateChecksum);
    input("kh-ident-form").addEventListener("input",()=>{editorDirty=true});
    input("kh-use-candidate")?.addEventListener("click",()=>{input("kh-gtin").value=i.pending.gtin;input("kh-mpn").value=i.pending.mpn;input("kh-source").value=i.pending.sources.slice(0,2).join(" | ").slice(0,500);input("kh-confirm").checked=false;editorDirty=true;updateChecksum();input("kh-gtin").focus()});
    input("kh-revert").addEventListener("click",()=>{editorDirty=false;notice="";renderEditor()});
    input("kh-ident-form").addEventListener("submit",async e=>{
      e.preventDefault();if(saving)return;
      const submit=e.target.querySelector('[type="submit"]');
      const msg=input("kh-form-note");
      try{
        const data={gtin:input("kh-gtin").value,mpn:input("kh-mpn").value,brand:input("kh-manufacturer").value,source:input("kh-source").value,confirmed:input("kh-confirm").checked};
        if(!data.gtin.trim()&&!data.mpn.trim()&&!data.brand.trim()) throw new Error("Enter at least one manufacturer identifier; there is nothing to save.");
        const change=prepareIdentityChange(p,data,options(p));
        saving=true;submit.disabled=true;submit.textContent="Checking…";
        const updated=saveRecord?await saveRecord(p,change.record):{...p,merchant_identifiers:change.record};
        rows=rows.map(x=>x.slug===p.slug?updated:x);if(preview)localSaves++;
        saving=false;editorDirty=false;noticeTone="green";notice=preview?"Test draft saved. Nothing was sent to the site.":"Identifiers saved. No publication was triggered.";renderEditor();
      }catch(err){saving=false;submit.disabled=false;submit.textContent=preview?"Save test draft":"Save identifiers only";msg.textContent=err instanceof Error?err.message:"Unable to save identifiers.";msg.className="kh-notice danger";}
    });
    showSchema(i);
  }
  function showSchema(i) {
    const labels=locale==="ar"?["العلامة التجارية","الباركود","رقم القطعة","رمز المنتج"]:["Manufacturer brand","GTIN","MPN","Shop SKU"];
    root.querySelector("#kh-identity-values").innerHTML=`<dl dir="${locale==="ar"?"rtl":"ltr"}">${[i.brand,i.gtin,i.mpn,i.schema.sku].map((v,j)=>`<div><dt>${labels[j]}</dt><dd><bdi>${fieldValue(v)}</bdi></dd></div>`).join("")}</dl>`;
    root.querySelector("#kh-schema").textContent=JSON.stringify({"@type":"Product",...i.schema},null,2);
    root.querySelectorAll("[data-locale]").forEach(b=>b.classList.toggle("active",b.dataset.locale===locale));
  }
  function canLeave(){return !saving&&(!editorDirty||window.confirm("Discard unsaved identifier inputs?"))}
  root.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.tab){if(b.dataset.tab===active)return;if(!canLeave())return;active=b.dataset.tab;editorDirty=false;notice="";render();root.scrollIntoView({block:"start"});}
    if(b.dataset.filter){status=b.dataset.filter;query="";type=brand="all";page=0;renderHealth();root.querySelector(".kh-table-panel").scrollIntoView({block:"start",behavior:"smooth"});}
    if(b.dataset.inspect){if(!canLeave())return;selected=b.dataset.inspect;active="identity";notice="";editorDirty=false;renderEditor();root.scrollIntoView({block:"start"});}
    if(b.dataset.locale){locale=b.dataset.locale;const p=rows.find(x=>x.slug===selected);showSchema(assessIdentity(p,options(p)));}
  });
  function render(){active==="health"?renderHealth():renderEditor();}
  render();
  return {getSummary:()=>summarizeHealth(entries())};
}
