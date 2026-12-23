import { markingCodes } from "./enquiry.mjs";
import { offer } from "./sell.mjs";
const digits = s => s.normalize("NFKC").replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15)).trim().toUpperCase();
function dimension(s,kind) {
  const raw=digits(s).replace(/\s+/g,"");
  if(kind==="rim"){
    const m=/^(\d{2})(?:[X×](\d{1,2}(?:\.\d)?))?(?:"|IN|INCH)?$/.exec(raw);
    return m ? m[1]+(m[2]?"X"+Number(m[2]):"") : "";
  }
  const m=/^(HL|LT|P)?(\d{3})[\/-](\d{2})(Z?R|\/|-)(\d{2})$/.exec(raw);
  return m ? (m[1]||"")+m[2]+"/"+m[3]+(m[4]==="ZR"?"ZR":"R")+m[5] : "";
}
const ratingOf=s=>digits(s).replace(/\s+/g,"").replace(/^\((\d{2,3})Y\)$/,"$1(Y)");
const brandOf=s=>digits(s).replace(/\s+/g," ");
const fields=["city","kind","size","brand","rating","qty","budget","lang","preference","useAI","code","year"];
export function normalise(input) {
  const fail=()=>{throw Error("Invalid sales filters")};
  if(input && typeof input==="object" && !Array.isArray(input))input={code:"",year:null,...input};
  if(!input || typeof input!=="object" || Array.isArray(input) || Object.keys(input).length!==fields.length ||
    !fields.every(k=>Object.hasOwn(input,k)) || !["dubai","sharjah"].includes(input.city) ||
    !["rim","tyre"].includes(input.kind) || !["en","ar"].includes(input.lang) ||
    !["compare","value","newest"].includes(input.preference) || !Number.isInteger(input.qty) ||
    input.qty<1 || input.qty>4 || typeof input.useAI!=="boolean" ||
    !(input.budget===null || (Number.isSafeInteger(input.budget)&&input.budget>0&&input.budget<=100000)) ||
    !(input.year===null || (Number.isInteger(input.year)&&input.year>=1990&&input.year<=2099)) ||
    ![input.size,input.brand,input.rating,input.code].every(s=>typeof s==="string" && s.length<=60)) fail();
  const size=dimension(input.size,input.kind),rating=ratingOf(input.rating),brand=brandOf(input.brand);
  const codes=markingCodes(input.code);
  if(!codes)fail();
  const code=codes.join(" ");
  if(input.kind==="rim"&&(code||input.year!==null))fail();
  if(!size || (rating && (input.kind!=="tyre" || !/^\d{2,3}(?:\/\d{2,3})?(?:[A-Z]|\(Y\))$/.test(rating))) ||
    !/^[A-Z0-9 .&-]{0,45}$/.test(brand) || /(?:\d[ .-]*){5}/.test(brand)) fail();
  return {...input,brand,rating,size,code};
}
function matches(row,q) {
  if(row.city!==q.city || row.kind!==q.kind || row.unit!=="each")return false;
  const size=dimension(row.size,q.kind);
  if(q.kind==="rim" ? size!==q.size && !size.startsWith(q.size+"X") :
    q.size!==size && q.size!==size.replace("ZR","R"))return false;
  if(q.year&&q.year!==row.year)return false;
  if(q.code){
    const marks=new Set(digits(row.title).split(/[^A-Z0-9]+/));
    if(!q.code.split(" ").every(code=>marks.has(code)))return false;
  }
  return (!q.brand||brandOf(row.brand)===q.brand) && (!q.rating||ratingOf(row.rating)===q.rating);
}
export function shortlist(rows,q,now=Date.now()) {
  const matched=rows.filter(r=>matches(r,q));
  const ready=matched.map(r=>offer(r,q.qty,now)).filter(r=>r.canQuote);
  const allowed=ready.filter(r=>q.budget===null || r.totalFils<=q.budget*100);
  allowed.sort((a,b)=>(q.preference==="newest" ? (b.year||0)-(a.year||0) : 0) ||
    a.totalFils-b.totalFils || (b.year||0)-(a.year||0) || a.slug.localeCompare(b.slug));
  const reason=!matched.length?"spec":!ready.length?"check":!allowed.length?"budget":"";
  // Distinct brands up front in a comparison, while keeping the lowest listed price.
  const choices=[];
  if(q.preference==="compare")for(const r of allowed)if(!choices.some(x=>x.brand===r.brand))choices.push(r);
  for(const r of allowed)if(!choices.includes(r))choices.push(r);
  return {choices:choices.slice(0,7),reason};
}
export function questions(q,rows) {
  if(q.kind==="rim")return ["bolt","vehicle"];
  const options=["vehicle"];
  if(!q.rating || rows.some(x=>!/^\d{2,3}/.test(x.rating)))options.unshift("rating");
  if(rows.some(r=>/\b(?:MO[01E]?|N[0-9]|AO|LR|RO[1-9]|RFT|ROF|RUN[ -]?FLAT)\b|\(\*\)/i.test(r.title)))options.unshift("mark");
  return options;
}
const follow={
  vehicle:["What’s the car’s make, model and year?","شو نوع السيارة وموديلها وسنة الصنع؟"],
  rating:["What load and speed rating does your vehicle require?","شو رمز الحمولة والسرعة المطلوب لسيارتك؟"],
  mark:["Does your car require a specific sidewall marking or run-flat tyres?","هل سيارتك تحتاج رمز خاص على جنب الإطار أو إطارات رن فلات؟"],
  bolt:["What are the car model, year, bolt pattern and offset?","شو موديل السيارة وسنة الصنع وقياس المسامير والأوفست؟"]
};
export function choose(q,selection,plan=null){
  const {choices}=selection;
  const first=choices[0];
  if(!first)return {rows:[],question:"vehicle"};
  const max=Math.min(3,choices.length);
  let ids=Array.from({length:max},(_,i)=>i);
  if(plan) {
    if(!Array.isArray(plan.order)||plan.order.length!==max||new Set(plan.order).size!==max||
       plan.order.some(i=>!Number.isInteger(i)||!choices[i])||!plan.order.includes(0)||
       (q.preference!=="compare" && plan.order.some((id,index)=>id!==index)))throw Error("Unverified selection");
    ids=plan.order;
  }
  const rows=ids.map(i=>choices[i]),valid=questions(q,rows);
  if(plan&&!valid.includes(plan.question))throw Error("Unverified question");
  return {rows,question:plan?.question||valid[0]};
}
const money=f=>new Intl.NumberFormat("en-AE",{maximumFractionDigits:2}).format(f/100);
export function formatDraft(q,selection,plan=null) {
  const ar=q.lang==="ar", say=(en,arabic)=>ar?arabic:en;
  const place=q.city==="dubai"?say("Dubai","دبي"):say("Sharjah","الشارقة");
  const {rows,question}=choose(q,selection,plan);
  if(!rows.length) {
    if(selection.reason==="budget")return say("I couldn’t verify a "+place+" website option within your total budget. Would you like us to check another brand or a different budget?",
      "ما لقيت خيار مؤكد ضمن ميزانيتك الإجمالية على موقع فرع "+place+". تفضّل نشوف ماركة ثانية أو نغيّر الميزانية؟");
    return say("I need to check the exact "+q.size+" specification and quantity with our "+place+" team before quoting. "+follow[q.kind==="rim"?"bolt":"vehicle"][0],
      "خلّني أتأكد من مواصفات "+q.size+" والكمية مع فرع "+place+" قبل ما أعطيك سعر. "+follow[q.kind==="rim"?"bolt":"vehicle"][1]);
  }
  const intro=say("Here’s what our "+place+" website lists for "+q.qty+(q.kind==="rim"?" wheel":" tyre")+(q.qty===1?"":"s")+" in size "+q.size+".",
    "حسب موقع فرع "+place+"، هذي الأسعار لمقاس "+q.size+" والعدد المطلوب "+q.qty+".");
  const lines=rows.map(r=>{
    const actual=dimension(r.size,r.kind);
    const extraSize=actual && !digits(r.title).replace(/\s+/g,"").includes(actual) ? actual : "";
    let title=[r.title,extraSize,r.year && !r.title.includes(String(r.year))?r.year:"",/^\d{2,3}/.test(r.rating)&&!r.title.replace(/\((\d{2,3})Y\)/g,"$1(Y)").includes(r.rating)?r.rating:""].filter(Boolean).join(" · ");
    const each=r.fourOnly?say("Set of 4 only · ","طقم ٤ فقط · "):say("AED "+money(r.priceFils)+" each · ",money(r.priceFils)+" درهم للحبة · ");
    return "• "+title+"\n"+each+say("AED "+money(r.totalFils)+" total",money(r.totalFils)+" درهم الإجمالي");
  });
  let note="";
  if(rows.length>1 && q.kind==="tyre" && new Set(rows.map(r=>r.rating)).size>1)note=say("Ratings differ. These are size matches only.","رموز الحمولة والسرعة تختلف. التطابق في المقاس فقط.");
  if(!note && q.kind==="tyre" && rows.some(r=>dimension(r.size,r.kind)!==q.size))
    note=say("A ZR listing is included. Please confirm the full required specification.",
      "من ضمن الخيارات إطار برمز ZR. يرجى تأكيد المواصفات المطلوبة بالكامل.");
  if(!note && q.kind==="rim" && new Set(rows.map(r=>dimension(r.size,"rim"))).size>1)
    note=say("Wheel widths differ or are unspecified. Verify the exact dimensions before comparing prices.",
      "عرض الجنوط مختلف أو غير محدد. تأكّد من المقاسات الكاملة قبل مقارنة الأسعار.");
  if(rows.length>1 && !note){
    const spread=Math.max(...rows.map(r=>r.totalFils))-Math.min(...rows.map(r=>r.totalFils));
    if(spread)note=say("The totals shown differ by up to AED "+money(spread)+".","الفرق بين إجماليات الخيارات المعروضة يوصل إلى "+money(spread)+" درهم.");
  }
  const basis=q.kind==="rim"
    ?say("Rim prices only. Confirm width, bolt pattern, offset, centre bore, load and brake clearance.",
      "الأسعار للجنوط فقط. لازم نتأكد من العرض والمسامير والأوفست وفتحة الوسط والتحمّل وخلوص الفرامل.")
    :say("Please check the original tyre label for both axles, including any required markings.",
      "يرجى مراجعة ملصق السيارة للمقاسات الأمامية والخلفية وأي رموز مطلوبة.");
  const disclaimer=say("Regular website estimates. The branch still needs to confirm stock, fitment, any offers and fitting charges.",
    "هذي أسعار الموقع العادية والتقديرية. لازم الفرع يتأكد من التوفر والتوافق وأي عروض ورسوم التركيب.");
  return [intro,...lines,note,basis,disclaimer,follow[question][Number(ar)]].filter(Boolean).join("\n\n");
}
