// Private entry by branch reference only. No background writes, contact or lead export.
const kinds={tyre:"Tyres",rim:"Rims",alignment:"Wheel alignment",balancing:"Balancing",mobile:"Mobile fitting",battery:"Battery",service:"Other service"};
const stages={new:"New",qualified:"Qualified",quoted:"Quoted",won:"Won",lost:"Lost"};
const losses={price:"Price",stock:"Stock",timing:"Timing",no_reply:"No reply",other:"Other"};
const money=new Intl.NumberFormat("en-AE",{maximumFractionDigits:2});
const aed=n=>n==null?"No quote":"AED "+money.format(n);
const time=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Dubai",day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const fmt=s=>time.format(new Date(s));
const closed=s=>s==="won"||s==="lost";
const toMs=stamp=>stamp?Date.parse(stamp+":00+04:00"):Infinity;
const titles={open:"Open leads",due:"Follow-ups due",won:"Won",lost:"Lost"};
const nameOf=r=>r.title||[kinds[r.kind],r.spec].filter(Boolean).join(" · ");
function node(tag,cls,text) {
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text!=null)el.textContent=text;
  return el;
}
function addOptions(select,values) {
  for(const [value,label] of Object.entries(values))select.add(new Option(label,value));
}
const amount=n=>Number.isFinite(n)&&n>=0.01&&n<=999999.99&&Math.abs(n*100-Math.round(n*100))<1e-7;
const patterns={tyre:/^(?:HL|LT|P)?[1-3]\d{2}\/\d{2}Z?R(?:1\d|2\d)$/,rim:/^(?:1\d|2\d)(?:[X×]\d{1,2}(?:\.\d)?)?$/};
function cleanSize(v,kind) {
  const s=String(v||"").trim().replace(/\s/g,"").toUpperCase();
  return patterns[kind]?.test(s)?s:"";
}
function leadRow(r,edit) {
  const line=node("li","cr-row");
  const id=node("div","cr-id");
  id.append(node("strong","",r.ref),node("span","cr-badge cr-"+r.stage,stages[r.stage]));
  const item=node("div","cr-item");
  item.append(node("strong","",nameOf(r)),node("small","",kinds[r.kind]+" · Qty "+r.qty+" · "+(r.lang==="ar"?"Arabic":"English")));
  const value=node("div","cr-value");
  value.append(node("strong","",r.stage==="won"?aed(r.wonAed):aed(r.quoteAed)),
    node("small","",r.stage==="won"?"Sale recorded":r.stage==="lost"?"Lost · "+losses[r.loss]:"Quote total"));
  const next=node("div","cr-next");
  const badge=r.optOut?"Do not contact":closed(r.stage)?"Closed":r.due?"Due now":r.priority==="high"?"High priority":"Normal priority";
  next.append(node("strong",r.optOut?"cr-red":r.due||r.priority==="high"?"cr-gold":"",badge),
    node("small","",r.optOut||closed(r.stage)?"No follow-up":r.followUp?time.format(new Date(toMs(r.followUp))):"No date set"));
  const btn=node("button","","Edit");
  btn.type="button";
  btn.setAttribute("aria-label","Edit "+r.ref);
  btn.addEventListener("click",()=>edit(r));
  line.append(id,item,value,next,btn);
  return line;
}

// Only the selected branch worksheet is used. Open quotations are not revenue.
const needsPlan=r=>!r.optOut&&!r.followUp&&["qualified","quoted"].includes(r.stage);
export function pipelineReview(rows) {
  const decided=rows.filter(r=>closed(r.stage));
  const won=decided.filter(r=>r.stage==="won").length;
  const unplanned=rows.filter(needsPlan);
  const quoted=unplanned.filter(r=>r.stage==="quoted");
  const reviewFils=quoted.reduce((n,r)=>n+Math.round(r.quoteAed*100),0);
  return {won,decided:decided.length,winRate:decided.length?100*won/decided.length:null,
    unplanned:unplanned.length,quoted:quoted.length,reviewAed:reviewFils/100};
}

export function mountCRM(el,city) {
  if(!["dubai","sharjah"].includes(city))throw Error("Unknown branch");
  const place=city==="dubai"?"Dubai":"Sharjah", prefix=city==="dubai"?"DU-":"SH-";
  const validRef=new RegExp("^"+prefix+"[0-9]{3,6}$");
  el.classList.add("cr");
  el.setAttribute("aria-label",place+" CRM");
  el.innerHTML=`
    <div class="cr-header">
      <div><h2 id="cr-heading"></h2><p id="cr-time">Dubai time · Private</p></div>
      <div class="cr-actions">
        <button type="button" id="cr-refresh">Refresh</button>
        <button type="button" id="cr-new" class="sd-primary">New lead</button>
      </div>
    </div>
    <p id="cr-status" role="status"></p>
    <section id="cr-totals" aria-label="All saved leads"></section>
    <p id="cr-review" class="cr-note"></p>
    <section class="sd-card" id="cr-editor" aria-labelledby="cr-title" hidden>
      <h2 id="cr-title"></h2>
      <p class="cr-note">Use an internal reference. Leave out names, phone numbers and other personal details.</p>
      <fieldset id="cr-fields">
        <label>Lead reference<input id="cr-ref" required maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
        <label>Request<select id="cr-kind"></select></label>
        <label><span id="cr-spec-label">Tyre size · Optional</span><input id="cr-spec" maxlength="16" autocomplete="off" spellcheck="false"></label>
        <label>Quantity<input id="cr-qty" type="number" min="1" max="99" required inputmode="numeric"></label>
        <label>Reply language<select id="cr-lang"><option value="en">English</option><option value="ar">Arabic</option></select></label>
        <label>Stage<select id="cr-stage"></select></label>
        <label>Quote total (AED)<input id="cr-quote" type="number" min="0.01" max="999999.99" step="0.01" inputmode="decimal" placeholder="Optional"></label>
        <label>Sale total (AED)<input id="cr-won" type="number" min="0.01" max="999999.99" step="0.01" inputmode="decimal"></label>
        <label>Loss reason<select id="cr-loss"><option value="">Select a reason</option></select></label>
        <label class="cr-date">Follow-up · Dubai time<input id="cr-follow" type="datetime-local" min="2000-01-01T00:00" max="2099-12-31T23:59" step="60"></label>
      </fieldset>
      <p id="cr-product" hidden></p>
      <label class="cr-check"><input id="cr-opt" type="checkbox"> Do not contact</label>
      <p id="cr-warning" hidden></p>
      <div class="cr-actions">
        <button type="button" class="sd-primary" id="cr-save">Save lead</button>
        <button type="button" id="cr-cancel">Cancel</button>
      </div>
      <p id="cr-feedback" role="alert"></p>
    </section>
    <div class="cr-bar">
      <label>Show<select id="cr-filter">
        <option value="all">All leads</option><option value="open">Open leads</option>
        <option value="due">Follow-ups due</option><option value="high">High priority</option>
        <option value="unplanned">Needs a follow-up date</option><option value="won">Won</option><option value="lost">Lost</option>
        <option value="blocked" id="cr-blocked">Do not contact</option>
      </select></label>
      <label>Find by reference<input id="cr-search" type="search" maxlength="9" autocomplete="off" spellcheck="false"></label>
      <p id="cr-count"></p>
    </div>
    <ul id="cr-leads" aria-label="Enquiries"></ul>
    <p class="sd-card" id="cr-empty" hidden></p>
    <button type="button" id="cr-more" hidden>Show more</button>
    <p class="cr-note">Open quotes and recorded wins are staff entries. Follow-ups appear here only. No messages are sent. Check contact permission before following up.</p>`;
  const $=id=>el.querySelector("#cr-"+id);
  const editor=$("editor"),filter=$("filter"),search=$("search"),feedback=$("feedback");
  $("heading").textContent=place+" enquiries";
  $("ref").placeholder=search.placeholder=prefix+"001";
  addOptions($("kind"),kinds);
  addOptions($("stage"),stages);
  addOptions($("loss"),losses);
  let snapshot=null,active=false,waiting=false,writing=false,edit=null,limit=20,epoch=0,timer;
  function paint() {
    clearTimeout(timer);
    if(!snapshot)return;
    // Re-evaluate deadlines while this desk is visible. No network request is needed.
    const now=Date.now();
    let next=Infinity;
    const rows=snapshot.leads.map(r=>{
      const open=!closed(r.stage);
      const deadline=open&&!r.optOut?toMs(r.followUp):Infinity;
      if(deadline>now)next=Math.min(next,deadline);
      const due=deadline<=now;
      return {...r,open,due,priority:due?"high":r.priority,deadline};
    });
    const s=snapshot.summary;
    const pipeline=pipelineReview(rows);
    const outcome=pipeline.winRate===null?"No closed leads yet":
      "Wins among closed leads: "+pipeline.won+" of "+pipeline.decided+" ("+pipeline.winRate.toFixed(1)+"%)";
    $("review").textContent=outcome+" · Qualified or quoted without a follow-up date: "+pipeline.unplanned+
      (pipeline.quoted?" · "+pipeline.quoted+" unscheduled quotes totalling "+aed(pipeline.reviewAed):"")+
      (pipeline.unplanned?". Check contact permission before assigning a date.":".");
    const values={open:s.open,due:rows.filter(r=>r.due).length,won:s.won,lost:s.lost};
    $("blocked").textContent="Do not contact ("+s.optedOut+")";
    const lossCounts=Object.keys(losses).map(k=>[k,rows.filter(r=>r.loss===k).length]).sort((a,b)=>b[1]-a[1]);
    const [cause,count]=lossCounts[0];
    const lossSummary=!count?"No losses":count===lossCounts[1][1]?"Mixed reasons":losses[cause]+" · "+count;
    const captions={open:aed(s.openQuoteAed)+" quoted",due:rows.filter(r=>r.priority==="high").length+" high priority",won:aed(s.wonAed)+" recorded",lost:lossSummary};
    $("totals").replaceChildren(...Object.keys(values).map(key=>{
      const card=node("button","cr-tile");
      card.type="button";
      card.dataset.filter=key;
      card.setAttribute("aria-pressed",String(filter.value===key));
      card.append(node("span","",titles[key]),node("strong","",values[key]),node("small","",captions[key]));
      card.addEventListener("click",()=>{filter.value=filter.value===key?"all":key;search.value="";refilter()});
      return card;
    }));
    const match=search.value.trim().toUpperCase();
    const group=filter.value;
    const visible=rows.filter(r=>r.ref.includes(match)&&(group==="all"||group==="blocked"&&r.optOut||
      group==="unplanned"&&needsPlan(r)||group==="open"&&r.open||group==="high"&&r.priority==="high"||group==="due"&&r.due||group===r.stage));
    visible.sort((a,b)=>Number(b.due)-Number(a.due)||Number(b.priority==="high")-Number(a.priority==="high")||
      Number(b.open)-Number(a.open)||a.deadline-b.deadline||String(b.updatedAt).localeCompare(String(a.updatedAt)));
    const shown=visible.slice(0,limit);
    $("leads").replaceChildren(...shown.map(r=>leadRow(r,openEditor)));
    $("more").hidden=shown.length===visible.length;
    $("empty").hidden=visible.length!==0;
    $("empty").textContent=rows.length?"No leads match this filter.":"No saved leads yet. Start with New lead or select a quote in the sales adviser.";
    $("count").textContent=shown.length+" of "+visible.length+" · Due first";
    $("time").textContent="Dubai time · Updated "+fmt(snapshot.asOf);
    if(!el.hidden && Number.isFinite(next))timer=setTimeout(paint,Math.min(next-now+50,2147483600));
  }
  function refilter(){limit=20;paint()}
  filter.addEventListener("change",refilter);
  search.addEventListener("input",refilter);
  $("more").addEventListener("click",()=>{limit+=20;paint()});
  function controls() {
    $("refresh").disabled=waiting;
    $("new").disabled=writing;
    $("fields").disabled=writing;
    $("opt").disabled=writing||!!edit?.optOut;
    $("cancel").disabled=writing;
    $("save").disabled=waiting||!active||!snapshot;
  }
  function change() {
    const stage=$("stage").value,kind=$("kind").value;
    const locked=$("opt").checked;
    $("won").parentElement.hidden=stage!=="won";
    $("loss").parentElement.hidden=stage!=="lost";
    $("follow").parentElement.hidden=closed(stage)||locked;
    $("spec").parentElement.hidden=!Object.hasOwn(patterns,kind);
    $("spec-label").textContent=kind==="rim"?"Diameter · Optional":"Tyre size · Optional";
    $("spec").placeholder=kind==="rim"?"24":"225/40R19";
    $("quote").placeholder=stage==="quoted"?"Required":"Optional";
    $("warning").hidden=!locked;
    $("warning").textContent=edit?.optOut?"Contact is permanently blocked for this lead.":"Saving will permanently block contact and cancel follow-ups for this lead.";
    feedback.textContent="";
  }
  $("kind").addEventListener("change",()=>{$("spec").value="";change()});
  $("stage").addEventListener("change",change);
  $("opt").addEventListener("change",change);
  function openEditor(lead={}) {
    if(writing)return false;
    if(edit){
      feedback.textContent="Save or cancel this lead before starting another.";
      editor.scrollIntoView({block:"nearest"});
      return false;
    }
    edit=lead;
    const existing=lead.version>0;
    $("title").textContent=existing?"Edit "+lead.ref:"New "+place+" lead";
    $("ref").readOnly=existing;
    $("ref").value=lead.ref||"";
    $("kind").value=lead.kind||"tyre";
    $("spec").value=lead.spec||"";
    $("qty").value=lead.qty??1;
    $("lang").value=lead.lang||"en";
    $("stage").value=lead.stage||"new";
    $("quote").value=lead.quoteAed??"";
    $("won").value=lead.wonAed??"";
    $("loss").value=lead.loss||"";
    $("follow").value=lead.followUp||"";
    $("opt").checked=!!lead.optOut;
    $("product").hidden=!lead.slug;
    $("product").textContent=lead.slug?(lead.title||lead.slug)+" · Website quote":"";
    for(const id of ["kind","spec","qty","quote"])$(id).disabled=!!lead.slug;
    $("save").textContent=existing?"Save changes":"Save lead";
    editor.hidden=false;
    change();
    controls();
    editor.scrollIntoView({block:"nearest"});
    $(existing?"stage":"ref").focus();
    return true;
  }
  function closeEditor() {
    edit=null;
    editor.hidden=true;
    feedback.textContent="";
    $("product").textContent="";
  }
  $("new").addEventListener("click",()=>openEditor());
  $("cancel").addEventListener("click",closeEditor);
  function readLead() {
    const kind=$("kind").value,stage=$("stage").value,optOut=$("opt").checked;
    const ref=$("ref").value.trim().toUpperCase();
    function invalid(field,message){feedback.textContent=message;$(field).focus();return null}
    if(!validRef.test(ref))return invalid("ref","Use "+prefix+" followed by 3 to 6 digits.");
    if(!edit.version&&snapshot.leads.some(r=>r.ref===ref))return invalid("ref","Reference already in use. Choose another or edit the existing lead.");
    const spec=cleanSize($("spec").value,kind);
    if(Object.hasOwn(patterns,kind)&&$("spec").value.trim()&&!spec)return invalid("spec","Check the size or leave it blank.");
    const qty=$("qty").valueAsNumber;
    if(!Number.isInteger(qty)||qty<1||qty>99)return invalid("qty","Enter 1 to 99 units.");
    const quoteAed=$("quote").value===""?null:$("quote").valueAsNumber;
    const wonAed=stage==="won"?$("won").valueAsNumber:null;
    if($("quote").validity.badInput||(quoteAed!==null||stage==="quoted")&&!amount(quoteAed))return invalid("quote","Enter a positive quote total in AED with up to two decimals.");
    if(stage==="won"&&!amount(wonAed))return invalid("won","Enter the recorded sale total in AED with up to two decimals.");
    const loss=stage==="lost"?$("loss").value:"";
    if(stage==="lost"&&!loss)return invalid("loss","Select a loss reason.");
    const followUp=closed(stage)||optOut?"":$("follow").value;
    if(!closed(stage)&&!optOut&&!$("follow").validity.valid)return invalid("follow","Enter a valid Dubai date and time.");
    return {ref,version:edit.version||0,kind,spec,slug:edit.slug||"",lang:$("lang").value,
      qty,stage,quoteAed,wonAed,loss,followUp,optOut};
  }
  async function sync(lead) {
    if(waiting)return;
    const token=++epoch;
    waiting=true;
    writing=!!lead;
    controls();
    const label=lead?feedback:$("status");
    label.textContent=lead?"Saving lead…":"Loading "+place+" leads…";
    const headers={"x-kat":"branch-crm","x-branch":city};
    if(lead)headers["Content-Type"]="application/json";
    try {
      const res=await fetch("/.netlify/functions/branch-crm",{method:lead?"POST":"GET",headers,
        credentials:"same-origin",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(18000),
        body:lead?JSON.stringify({action:"save",lead}):undefined});
      const data=res.headers.get("content-type")?.includes("application/json")?await res.json():null;
      if(token!==epoch)return;
      if(!res.ok){
        if(res.status===409){
          label.textContent=data?.error==="catalogue"?"Website details changed. Cancel and check the product again.":data?.error==="opt_out"?"Contact is blocked. Cancel and refresh this record.":"Reference or version conflict. Cancel, refresh and review the latest record.";
          return;
        }
        if(res.status===400){label.textContent="Review the reference, size, amounts and follow-up date.";return}
        throw Error("Unavailable");
      }
      if(data?.city!==city||!Number.isFinite(Date.parse(data.asOf))||!Array.isArray(data.leads)||
        !data.leads.every(r=>validRef.test(r?.ref)&&Number.isInteger(r.version)&&r.version>0&&Object.hasOwn(kinds,r.kind)&&Object.hasOwn(stages,r.stage))||
        !data.summary||!["open","won","lost","wonAed","openQuoteAed","optedOut"].every(k=>Number.isFinite(data.summary[k])))throw Error("Invalid branch report");
      if(lead&&!data.leads.some(r=>r.ref===lead.ref&&r.version>lead.version))throw Error("Unverified save");
      snapshot=data;
      if(lead){
        closeEditor();
        filter.value="all";
        search.value="";
        limit=20;
      }
      paint();
      $("status").textContent=lead?lead.ref+" saved in "+place+".":"";
    } catch {
      if(token!==epoch)return;
      snapshot=null;
      for(const id of ["totals","leads","review"])$(id).replaceChildren();
      $("count").textContent="";
      $("empty").hidden=$("more").hidden=true;
      $("time").textContent="Dubai time · Data unavailable";
      $("blocked").textContent="Do not contact";
      $("status").textContent=lead?"Could not confirm the save. Refresh and check the reference before trying again.":"Could not load leads. Check your staff sign-in and refresh.";
      feedback.textContent="";
    } finally {
      if(token===epoch){waiting=false;writing=false;controls()}
    }
  }
  $("save").addEventListener("click",()=>{
    if(!active||!snapshot||waiting||!edit)return;
    const lead=readLead();
    if(lead)sync(lead);
  });
  $("refresh").addEventListener("click",()=>sync());
  window.addEventListener("pagehide",()=>{
    epoch++;
    clearTimeout(timer);
    active=waiting=writing=false;
    snapshot=null;
    closeEditor();
    $("review").replaceChildren();
    $("totals").replaceChildren();
    $("leads").replaceChildren();
    controls();
  });
  function activate(){active=true;return sync()}
  controls();
  return {
    activate,
    prefill(data){
      if(!data||!["tyre","rim"].includes(data.kind)||!Number.isInteger(data.qty)||data.qty<1||data.qty>4||
        !Number.isSafeInteger(data.totalFils)||!amount(data.totalFils/100)||typeof data.slug!=="string"||
        !/^[a-z0-9-]+$/.test(data.slug)||typeof data.title!=="string")return false;
      if(!active)activate();
      const size=data.spec||data.title.match(/(?:HL|LT|P)?[1-3]\d{2}\/\d{2}Z?R\d{2}/i)?.[0]||"";
      return openEditor({slug:data.slug,title:data.title,kind:data.kind,spec:cleanSize(size,data.kind),qty:data.qty,
        quoteAed:data.totalFils/100,stage:"quoted",lang:data.lang==="ar"?"ar":"en"});
    }
  };
}
