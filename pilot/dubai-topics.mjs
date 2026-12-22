// Fixed Dubai destinations. No customer text, metrics or credentials.
export const domain = "https://khalidamintyres.com";
export const topics = [
  ["rims","rims","Rims & alloy wheels","جنوط ورنقات السيارات","Distinguish a single rim from a set of four. Include finish, bolt pattern and offset.","tyres","balancing"],
  ["tyres","tyres","Tyre prices","أسعار الإطارات","Identify the size, model and production year before comparing prices for one tyre or four.","rims","mobile"],
  ["alignment","wheel-alignment","Wheel alignment","ميزان وضبط زوايا العجلات","Explain what an alignment check covers. Keep balancing as a separate service.","balancing","tyres"],
  ["balancing","wheel-balancing","Wheel balancing","ترصيص العجلات","Describe the wheel and tyre check. Do not promise to fix every vibration.","alignment","rims"],
  ["mobile","mobile-tyre-fitting","Mobile tyre fitting","تركيب الإطارات المتنقل","Ask about tyre size, area and access. Confirm coverage and visit fees before quoting.","tyres","battery"],
  ["battery","car-battery","Car battery replacement","تبديل بطارية السيارة","Ask for the vehicle model and battery specification. Check service availability before booking.","mobile","tyres"]
].map(([key,slug,en,ar,brief,...related])=>({key,slug,en,ar,brief,related}));
export function destination(topic,lang){
  if(!topics.includes(topic)||!["en","ar"].includes(lang))throw Error("Unsupported destination");
  return (lang==="ar"?"/ar/":"/")+topic.slug+"-dubai/";
}

export function briefFor(topic,lang){
  const ar=lang==="ar";
  const title=topic[lang]+(ar?" في دبي | خالد أمين للإطارات":" in Dubai | Khalid Amin Tyres");
  return {title,h1:topic[lang]+(ar?" في دبي":" in Dubai"),links:topic.related.map(id=>{
    const t=topics.find(z=>z.key===id);
    return {url:destination(t,lang),label:t[lang]+(ar?" في دبي":" in Dubai")};
  })};
}
