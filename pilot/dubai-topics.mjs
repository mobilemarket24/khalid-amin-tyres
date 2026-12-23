// Fixed website destinations. No customer text, metrics or credentials.
export const domain = "https://khalidamintyres.com";
export const topics = [
  ["rims","rims","Rims & alloy wheels","جنوط ورنقات السيارات","Distinguish a single rim from a set of four. Check width, finish, bolt pattern, offset, hub bore, load and clearance. Keep a photo label distinct from verified fitment.","tyres","balancing"],
  ["tyres","tyres","Tyre prices","أسعار الإطارات","Match model, size, load, speed, approvals and known year. Compare the same quantity and fitting terms. Never divide a four-only offer into a single-tyre price.","rims","mobile"],
  ["alignment","wheel-alignment","Wheel alignment","ميزان وضبط زوايا العجلات","Explain what an alignment check covers. Keep balancing as a separate service.","balancing","tyres"],
  ["balancing","wheel-balancing","Wheel balancing","ترصيص العجلات","Describe the wheel and tyre check. Do not promise to fix every vibration.","alignment","rims"],
  ["mobile","mobile-tyre-fitting","Mobile tyre fitting","تركيب الإطارات المتنقل","Ask about tyre size, quantity, area and access. Confirm coverage and visit fees before quoting.","tyres","battery"],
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

// Draft buyer guidance only. Never project a price, booking or compatibility from a topic.
const buyerQuestions={
  rims:[
    ["Is the price for one rim or a set?", "Confirm the quantity, finish and whether tyres or hardware are included. Ask the branch to check the bolt pattern, offset and clearance for your model and trim."],
    ["السعر للجنط الواحد أم للطقم؟", "تأكّد من العدد واللون وهل السعر يشمل الإطارات أو ملحقات التركيب. اطلب من الفرع التحقق من توزيع البراغي والأوفست والخلوص حسب طراز سيارتك وفئتها."]
  ],
  tyres:[
    ["How do I compare two tyre quotes?", "Match the size, load and speed ratings, model and production year when listed. Ask for the total for your quantity, including applicable tax and fitting charges."],
    ["كيف أقارن بين عرضين للإطارات؟", "طابق المقاس ومؤشري الحمولة والسرعة والموديل وسنة الإنتاج إن ذُكرت. اطلب إجمالي العدد المطلوب شاملاً الضريبة وأي رسوم للتركيب."]
  ],
  mobile:[
    ["What will mobile fitting cost at my location?", "Send the tyre size, quantity, area and access details. Ask the branch to confirm coverage, the visit fee and the full fitted price before booking."],
    ["كم يكلّف تركيب الإطارات عندي؟", "أرسل المقاس والعدد واسم المنطقة وتفاصيل الوصول. تأكّد من تغطية منطقتك ورسوم الزيارة والإجمالي مع التركيب قبل الحجز."]
  ],
  alignment:[
    ["What should I ask before booking alignment?", "Describe any steering pull or uneven wear. Ask whether the quoted amount covers measurement only or adjustment too, and whether balancing is separate."],
    ["ماذا أسأل قبل حجز ضبط الزوايا؟", "اذكر إذا كانت السيارة تنحرف أو كان تآكل الإطارات غير متساوٍ. اسأل إذا كان السعر للقياس فقط أم يشمل الضبط أيضاً وهل الترصيص منفصل."]
  ],
  balancing:[
    ["Can I request a wheel balancing quote?", "Tell the branch how many wheels need checking and when you notice vibration. Ask what the quote includes and whether further inspection is needed."],
    ["كيف أطلب سعر ترصيص العجلات؟", "اذكر عدد العجلات ومتى تلاحظ الاهتزاز. اسأل عن تفاصيل السعر وهل تحتاج السيارة إلى فحص إضافي."]
  ],
  battery:[
    ["How do I request a replacement battery quote?", "Share the vehicle model, year and battery specification. Confirm compatibility, installation charges and the warranty for the exact battery."],
    ["كيف أطلب سعر تبديل البطارية؟", "أرسل طراز السيارة وسنة الصنع ومواصفات البطارية. تأكّد من التوافق ورسوم التركيب وضمان البطارية المحددة."]
  ],
  patrol:[
    ["Which tyre size should I request for my Patrol?", "Share the model year, trim and the tyre sizes on the vehicle placard for both axles. Confirm any wheel changes with the branch before choosing a tyre."],
    ["أي مقاس أطلب لنيسان باترول؟", "أرسل سنة الصنع والفئة والمقاسات الأمامية والخلفية على ملصق السيارة. أخبر الفرع بأي تغيير في الجنوط قبل اختيار الإطارات."]
  ]
};
export function briefFor(topic,lang){
  const ar=lang==="ar";
  const local=sharjah.includes(topic);
  const list=local?sharjah:topics;
  const suffix=local?(ar?" في الشارقة":" in Sharjah"):(ar?" في دبي":" in Dubai");
  const title=topic[lang]+suffix+(ar?" | خالد أمين للإطارات":" | Khalid Amin Tyres");
  const [question,answer]=buyerQuestions[topic.key][ar?1:0];
  const cta=ar?"اطلب عرض سعر من فرع "+(local?"الشارقة":"دبي"):"Request a quote from "+(local?"Sharjah":"Dubai");
  return {title,h1:topic[lang]+suffix,question,answer,cta,links:topic.related.map(id=>{
    const t=list.find(z=>z.key===id);
    return {url:destination(t,lang),label:t[lang]+suffix};
  })};
}
