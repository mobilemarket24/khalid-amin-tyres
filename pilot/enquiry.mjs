// Entirely local. Only prefill when the whole enquiry is understood.
// Return nothing on unknown words, extra numbers, multiple products, or other cities.
const normal = text=>text.normalize("NFKC").toLowerCase().replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15))
  .replace(/[أإآ]/g,"ا").replace(/ی/g,"ي").replace(/[\u064B-\u065Fـ]/g,"").trim().replace(/\s+/g," ");
const brandNames = new Map([
  ["بيريللي","Pirelli"],["بيريلي","Pirelli"],["ميشلان","Michelin"],["ميشلين","Michelin"],
  ["كونتيننتال","Continental"],["بريجستون","Bridgestone"],["بريدجستون","Bridgestone"],
  ["يوكوهاما","Yokohama"],["دنلوب","Dunlop"],["قوديير","Goodyear"],["جوديير","Goodyear"]
]);
// The form, enquiry parser and server use the same closed vocabulary.
// A model, an OE mark and construction marks can all constrain one item.
const groups=[/^(?:P7|PZ4)$/, /^(?:N\d|MO[01]?|AO|LR)$/, /^XL$/, /^RFT$/];
export function markingCodes(raw) {
  if(typeof raw!=="string" || raw.length>60)return null;
  const tokens=normal(raw).toUpperCase().split(" ").filter(Boolean);
  const fields=tokens.map(t=>groups.findIndex(pattern=>pattern.test(t)));
  return fields.includes(-1) || new Set(fields).size!==tokens.length ? null : tokens;
}
export function parseEnquiry(message,city,rows) {
  if(typeof message!=="string"||message.length>250||!["sharjah","dubai"].includes(city)||!rows?.length)return null;
  let text=normal(message)
    .replace(/\b((?:hl|lt|p)?\d{3})\s*[\/-]\s*(\d{2})\s*(z?r|[\/-])\s*(\d{2})\b/g,
      (_,width,profile,type,inches)=>width+"/"+profile+(type==="zr"?"zr":"r")+inches)
    .replace(/\((\d{2,3})y\)/g,"$1(y)");
  if(!text||/[<>@:{};+=]|(?:\d[ ().-]*){7}/.test(text.replace(/\d{3}\/\d{2}z?r\d{2}/g," ")))return null;
  const details={qty:null,kind:"tyre",brand:"",code:"",size:"",budget:null,rating:"",year:null,lang:/[ء-ي]/.test(text)?"ar":"en"};
  const brands=new Map(brandNames);
  for(const r of rows)if(r.city===city&&r.brand&&/^[a-z0-9&.-]+$/i.test(r.brand))brands.set(normal(r.brand),r.brand);
  const seen=new Set();
  const set=(key,value)=>{
    if(seen.has(key))return false;
    seen.add(key);details[key]=value;return true;
  };
  text=text.replace(/[?؟,،!]/g," ").replace(/\b(?:total budget|budget|total)\s+(?:aed\s*)?(\d{2,5})(?:\s*aed)?\b|(?:ميزانيتي|ميزانية|بحد اقصى)\s+(\d{2,5})(?:\s*درهم)?/g,
    (_,en,ar)=>set("budget",Number(en||ar))?" ":" invalid ");
  for(const word of text.split(/\s+/).filter(Boolean)){
    if((city==="dubai"?["dubai","دبي","بدبي","dxb"]:["sharjah","الشارقة","بالشارقة","shj"]).includes(word))continue;
    if(/^(?:i|want|need|for|in|please|price|of|size|how|much|hello|hi|ابي|ابا|ابغي|احتاج|اريد|بكم|سعر|كم|مقاس|في|لو|سمحت|عندكم)$/.test(word))continue;
    let ok=false;
    if(/^([1-4])x?$/.test(word))ok=set("qty",Number(word[0]));
    else if(/^(?:four|اربعة|اربع)$/.test(word))ok=set("qty",4);
    else if(/^(?:tyres?|tires?|تواير|اطارات|تاير|كفرات)$/.test(word))ok=set("kind","tyre");
    else if(/^(?:rims?|wheels?|جنوط|رنجات|رنقات)$/.test(word))ok=set("kind","rim");
    else if(/^(?:(?:hl|lt|p)?\d{3}\/\d{2}z?r\d{2}|(?:1[3-9]|2[0-9])(?:[x×]\d{1,2}(?:\.\d)?)?)$/.test(word))ok=set("size",word.toUpperCase());
    else if(/^\d{2,3}(?:\/\d{2,3})?(?:[htvwys]|\(y\))$/.test(word))ok=set("rating",word.toUpperCase());
    else if(/^20(?:1|2)\d$/.test(word))ok=set("year",Number(word));
    else if(markingCodes(word)?.length){
      const codes=markingCodes(details.code+" "+word);
      if(!codes)return null;
      details.code=codes.join(" ");ok=true;
    }
    else if(brands.has(word))ok=set("brand",brands.get(word));
    if(!ok)return null;
  }
  if(!details.qty||!details.size)return null;
  if(details.kind==="rim" ? details.rating||details.code||details.year||details.size.includes("/") : !details.size.includes("/"))return null;
  return details;
}
