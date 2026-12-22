// Fixed website destinations. No customer text, metrics or credentials.
export const domain = "https://khalidamintyres.com";
export const topics = [
  ["rims","rims","Rims & alloy wheels","جنوط ورنقات السيارات","Distinguish a single rim from a set of four. Include finish, bolt pattern and offset.","tyres","balancing"],
  ["tyres","tyres","Tyre prices","أسعار الإطارات","Identify the size, model and production year before comparing prices for one tyre or four.","rims","mobile"],
  ["alignment","wheel-alignment","Wheel alignment","ميزان وضبط زوايا العجلات","Explain what an alignment check covers. Keep balancing as a separate service.","balancing","tyres"],
  ["balancing","wheel-balancing","Wheel balancing","ترصيص العجلات","Describe the wheel and tyre check. Do not promise to fix every vibration.","alignment","rims"],
  ["mobile","mobile-tyre-fitting","Mobile tyre fitting","تركيب الإطارات المتنقل","Ask about tyre size, area and access. Confirm coverage and visit fees before quoting.","tyres","battery"],
  ["battery","car-battery","Car battery replacement","تبديل بطارية السيارة","Ask for the vehicle model and battery specification. Check service availability before booking.","mobile","tyres"]
].map(([key,slug,en,ar,brief,...related])=>({key,slug,en,ar,brief,related}));
const sharjah = topics.slice(0,5).map(t=>({...t,related:t.related.map(id=>id==="battery"?"patrol":id)}));
sharjah.push({key:"patrol",slug:"tyres",en:"Nissan Patrol tyres",ar:"إطارات نيسان باترول",
  brief:"Ask for model year, trim and the markings on both axles before suggesting a specification.",related:["tyres","alignment"]});
export function branchTopics(city){
  if(city==="dubai")return topics;
  if(city==="sharjah")return sharjah;
  throw Error("Invalid branch");
}
export function destination(topic,lang){
  if((!topics.includes(topic)&&!sharjah.includes(topic))||!["en","ar"].includes(lang))throw Error("Unsupported destination");
  return (lang==="ar"?"/ar/":"/")+topic.slug+(topics.includes(topic)?"-dubai/":"-sharjah/")+(topic.key==="patrol"?"nissan-patrol/":"");
}

export function briefFor(topic,lang){
  const ar=lang==="ar";
  const local=sharjah.includes(topic);
  const list=local?sharjah:topics;
  const suffix=local?(ar?" في الشارقة":" in Sharjah"):(ar?" في دبي":" in Dubai");
  const title=topic[lang]+suffix+(ar?" | خالد أمين للإطارات":" | Khalid Amin Tyres");
  return {title,h1:topic[lang]+suffix,links:topic.related.map(id=>{
    const t=list.find(z=>z.key===id);
    return {url:destination(t,lang),label:t[lang]+suffix};
  })};
}
