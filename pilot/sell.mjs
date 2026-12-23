// Used by the authenticated desk and the sales checks. No network, state or AI.
function fold(value) {
  return String(value??"").normalize("NFKC").toLowerCase()
    .replace(/[٠-٩۰-۹]/g, c=>String(c.charCodeAt(0)&15))
    .replace(/[\u064B-\u065Fـ\u200E\u200F]/g,"").replace(/[إأآ]/g,"ا")
    .replace(/ميشلان|ميشلين/g,"michelin").replace(/بيريل+ي|بريللي/g,"pirelli")
    .replace(/كونتي?ننتال/g,"continental").replace(/بري?د?جستون/g,"bridgestone")
    .replace(/جوديير|قوديير/g,"goodyear").replace(/يوكو?هاما/g,"yokohama")
    .replace(/اوتاني/g,"otani").replace(/فيتور/g,"vitour").replace(/رودستون/g,"roadstone").replace(/زيتوم|زيتام/g,"zetum").replace(/دانلوب|دنلوب/g,"dunlop")
    .replace(/(\d{3})\s*[\/-]\s*(\d{2})\s*(?:z?r|\/|-)\s*(\d{2})/g," $1/$2r$3 ")
    .replace(/(\d+)\s*[x×]\s*(\d+)/g,"$1x$2").replace(/\s+/g," ").trim();
}
export function selectOffers(rows, {query="",kind="all",qty=4},now=Date.now()) {
  const terms=fold(query).split(" ").filter(Boolean);
  return rows.filter(r=>{
    if(kind!=="all" && r.kind!==kind) return false;
    const bag=fold([r.sku,r.title,r.brand,r.model,r.size,r.year,r.rating,r.slug].join(" "));
    return terms.every(t=>bag.includes(t));
  }).map(row=>offer(row,qty,now)).sort((a,b)=>
    Number(b.canQuote)-Number(a.canQuote)||
    (a.priceFils??Infinity)-(b.priceFils??Infinity)||a.slug.localeCompare(b.slug));
}

export const siteTTL=5*60*1000;
// Keep a dubious listing visible for staff review. Never turn it into a
// per-piece quote merely because price and stock happen to be populated.
export function listingConflict(row) {
  if(row.yearConflict)return "Production years disagree. Verify the website listing.";
  if(row.unit!=="each")return "";
  const title=fold(row.title).toUpperCase();
  if(!title)return "Verify the product title.";
  if(!row.fourOnly && (/\b(?:SET|PAIR|BUNDLE|PACK|KIT|[2-9]\s*(?:PCS?|PIECES?|TYRES?|TIRES?|RIMS?|WHEELS?))\b|طقم|حبتين|زوج/.test(title) ||
      /(?:^|-)(?:set|pair|bundle|kit|[2-9]pcs)(?:-|$)/i.test(row.slug||"")))
    return "Confirm the pack size and price basis.";
  if(row.kind==="rim"){
    const size=fold(row.size).replace(/(?:in(?:ch)?|")$/,"").trim().replace(/\.0$/,"");
    const dimensions=title.match(/\b[12]\dX\d{1,2}(?:\.\d)?\b/g)||[];
    if(dimensions.some(d=>d.toLowerCase().replace(/\.0$/,"")!==size && !d.toLowerCase().startsWith(size+"x")))
      return "Verify the wheel dimensions.";
    return "";
  }
  if(row.kind!=="tyre")return "";
  // Preserve HL/LT/P prefixes, which are part of the size. fold() can
  // insert a space after a prefix. Check all size claims in the title.
  const sizes=title.match(/\b(?:(?:HL|LT|P)\s*)?\d{3}\/\d{2}R\d{2}\b/g)||[];
  const key=x=>fold(x).replace(/\s+/g,"");
  if(sizes.some(s=>key(s)!==key(row.size)))return "Verify the tyre size.";
  const marks=new Set(title.split(/[^A-Z0-9]+/));
  if([...marks].filter(m=>/^(?:N\d|MO[01]?|AO|LR)$/.test(m)).length>1 ||
     (marks.has("P7") && marks.has("PZ4")))return "Verify the model and OE markings.";
  const rating=s=>s.replace(/^\((\d{2,3})Y\)$/,"$1(Y)");
  const claims=title.match(/(?<![A-Z0-9])(?:\(\d{2,3}Y\)|\d{2,3}(?:\/\d{2,3})?(?:[QRSTHUVWY]|\(Y\)))(?![A-Z0-9])/g)||[];
  const ratings=new Set(claims.map(rating));
  if(ratings.size>1 || (row.rating && ratings.size && !ratings.has(rating(fold(row.rating).toUpperCase()))))
    return "Verify the load and speed rating.";
  if(row.year && (title.match(/\b20[12]\d\b/g)||[]).some(y=>Number(y)!==row.year))
    return "Verify the production year.";
  return "";
}
export function offer(row,qty,now=Date.now()) {
  const hold=reason=>({...row,totalFils:null,canQuote:false,reason});
  if(!Number.isSafeInteger(row.readAt)||!Number.isSafeInteger(now)||now-row.readAt>=siteTTL||row.readAt-now>60000)
    return hold("Refresh the branch website listings.");
  if(!Number.isInteger(qty)||qty<1||qty>4) return hold("Confirm the quantity.");
  const conflict=listingConflict(row);
  if(conflict)return hold(conflict);
  if(row.priceConflict) return hold("Price fields disagree. Ask a manager.");
  if(!Number.isSafeInteger(row.priceFils*4)||!Number.isInteger(row.priceFils)||row.priceFils<=0)
    return hold("Verify the regular price.");
  if(row.fourOnly && qty!==4) return hold("Sold as four rims only.");
  if(row.kind==="kit" ? row.unit!=="set" : row.unit!=="each")return hold("Confirm the pricing unit.");
  if(!["in_stock","limited"].includes(row.siteStatus))return hold("Check availability with the branch.");
  if(!Number.isSafeInteger(row.siteQty)||row.siteQty<0) return hold("Website quantity unspecified.");
  if(row.siteQty<qty) return hold("Not enough listed "+(row.kind==="kit"?"sets.":"units."));
  return {...row,canQuote:true,totalFils:row.priceFils*qty,reason:"Website estimate. Confirm before sale."};
}

export function productDraft(row,qty,lang,now=Date.now()) {
  const ar=lang==="ar", r=offer(row,qty,now);
  if(!["dubai","sharjah"].includes(row.city))throw Error("Missing branch");
  const place = row.city==="dubai" ? (ar?"دبي":"Dubai") : (ar?"الشارقة":"Sharjah");
  if(listingConflict(row))return ar?
    "خلّنا نراجع مواصفات المنتج ووحدة البيع مع فرع "+place+" قبل تأكيد السعر.":
    "Let us verify the product details and selling unit with our "+place+" branch before quoting.";
  const title=[r.title,r.year&&!r.title.includes(String(r.year))?r.year:""].filter(Boolean).join(" · ");
  const money=n=>(n/100).toLocaleString("en-AE",{maximumFractionDigits:2});
  if(!r.canQuote) return ar?
    "بالنسبة إلى "+title+"، خلّنا نتأكد من تفاصيل الطلب والسعر والتوفر في فرع "+place+" قبل تأكيد العرض.":
    "For "+title+", let us verify the exact item, price and availability at our "+place+" branch before quoting.";
  const kit=r.unit==="set";
  return ar?
    title+" — حسب موقع فرع "+place+"، سعر "+(kit?"الطقم":"القطعة")+" "+money(r.priceFils)+" درهم. المجموع التقديري لعدد "+qty+" هو "+money(r.totalFils)+" درهم. نحتاج تأكيد التوفر والمواصفات وتكلفة التركيب مع الفرع. ما نوع السيارة وسنة الصنع؟":
    title+" — Our "+place+" website lists AED "+money(r.priceFils)+(kit?" per set.":" each.")+" Estimate for "+qty+(kit?(qty===1?" set":" sets"):"")+": AED "+money(r.totalFils)+". Our team needs to confirm stock, specifications and fitting charges. What’s your vehicle model and year?";
}
