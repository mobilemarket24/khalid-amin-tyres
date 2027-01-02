// Shared by the static year-specific page and its timed Netlify response.
// A missing clock always renders the regular price enquiry. Never infer a one-tyre price.
export const path = '/offers/michelin-primacy-suv-plus-275-60r20-115h-2025/';
const origin = 'https://khalidamintyres.com';
export const startsAt = Date.parse('2026-12-21T14:10:00+04:00');
export const endsAt = startsAt + 240 * 60 * 60 * 1000;
export const isLive = now => startsAt <= now && now < endsAt;
export function campaign(ar, now = 0) {
  const active = isLive(now);
  const lang = ar ? 'ar' : 'en';
  const t = (en, arabic) => ar ? arabic : en;
  const root = ar ? '/ar' : '';
  const url = origin + root + path;
  const product = 'Michelin Primacy SUV+ 275/60R20 115H';
  const title = active
    ? t(product+' | 4 Tyres AED 2,799', 'ميشلان برايمسي SUV+ مقاس 275/60R20 115H | 4 إطارات بـ 2,799 درهم')
    : t(product+' (2025) | Dubai & Sharjah', 'ميشلان برايمسي SUV+ مقاس 275/60R20 115H إنتاج 2025 في دبي والشارقة');
  const description = active
    ? t('Get 4 Michelin Primacy SUV+ 275/60R20 115H tyres made in 2025 for AED 2,799 with VAT in Dubai and Sharjah. Free fitting, balancing and valves. Limited stock.',
        'طقم 4 إطارات ميشلان برايمسي SUV+ مقاس 275/60R20 115H إنتاج 2025 بسعر 2,799 درهم مع الضريبة في دبي والشارقة. تركيب وترصيص وبلف لكل إطار مجاناً. الكمية محدودة.')
    : t('Check the price and availability of four Michelin Primacy SUV+ 275/60R20 115H tyres made in 2025 with Khalid Amin Tyres in Dubai and Sharjah.',
        'استفسر عن سعر وتوافر 4 إطارات ميشلان برايمسي SUV+ مقاس 275/60R20 115H إنتاج 2025 لدى خالد أمين للإطارات في دبي والشارقة.');
  // Once the offer ends this is an enquiry page with no ratings or reviews.
  const schema = active ? {
    '@context':'https://schema.org', '@type':'Product', '@id':url+'#set',
    url, name:product+t(' (2025) – set of 4 tyres',' (2025) – طقم 4 إطارات'),
    description, brand:{'@type':'Brand',name:'Michelin'}, model:'Primacy SUV+', size:'275/60R20 115H',
    image:[origin+'/michelin/primacy.webp',origin+'/michelin/tread.webp'],
    additionalProperty:[{'@type':'PropertyValue',name:t('Year made','سنة الإنتاج'),value:'2025'},
      {'@type':'PropertyValue',name:t('Tyres per set','عدد الإطارات في الطقم'),value:4}],
    offers:{
      '@type':'Offer', url, price:'2799.00', priceCurrency:'AED',
      validFrom:new Date(startsAt).toISOString(), validThrough:new Date(endsAt-1).toISOString(),
      priceValidUntil:new Date(endsAt-1+4*3600000).toISOString().slice(0,10),
      availability:'https://schema.org/LimitedAvailability',
      seller:{'@type':'Organization', name:'Khalid Amin Tyres', url:origin+'/'},
      availableAtOrFrom:['dubai','sharjah'].map(id=>({'@id':origin+'/#'+id+'-branch'}))
    }
  } : undefined;
  const graph = { '@context':'https://schema.org','@graph':[
    { '@type':'Organization','@id':origin+'/#organization',name:'Khalid Amin Tyres',url:origin+'/' },
    { '@type':'WebPage','@id':url+'#webpage',url,name:title,inLanguage:lang+'-AE',
      publisher:{'@id':origin+'/#organization'},
      ...(schema ? {mainEntity:{'@id':schema['@id']}} : {description}) },
    ...[['sharjah','Khalid Amin Tyres','+971507374697','LERVNcG3KYdUgw736','Industrial Area 4','Sharjah'],
        ['dubai','Al Faris Al Malaki Tyres Trading LLC','+971561615010','XTaoALWe5LUrfQPVA','Al Manara Street, Al Quoz 1','Dubai']]
       .map(([id,name,telephone,map,streetAddress,addressLocality])=>({
         '@type':'TireShop','@id':origin+'/#'+id+'-branch',name,telephone,hasMap:'https://maps.app.goo.gl/'+map,
         address:{'@type':'PostalAddress',streetAddress,addressLocality,addressCountry:'AE'},
         url:origin+root+'/tyres-'+id+'/'
       })),...(schema ? [schema] : [])
  ]};
  const meta = `<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:title" content="${title}"><meta property="og:description" content="${description}">
<meta property="og:type" content="product"><meta property="og:url" content="${url}">
<meta property="og:locale" content="${lang}_AE"><meta property="og:image" content="${origin}/michelin/primacy.webp">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(graph).replaceAll('<','\\u003c')}</script>`;
  const remaining = Math.max(0, Math.ceil((endsAt-now)/1000));
  const parts = [Math.floor(remaining/86400),Math.floor(remaining/3600)%24,Math.floor(remaining/60)%60,remaining%60];
  const clock = parts.map(n=>String(n).padStart(2,'0'));
  const until = new Intl.DateTimeFormat(ar?'ar-AE-u-nu-latn':'en-AE',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Dubai'}).format(endsAt);
  const icons = name => `<svg class="icon" aria-hidden="true" focusable="false"><use href="#${name}"/></svg>`;
  const ask = (number, city) => {
    const message = active
      ? t(`Hello ${city} team, is the set of 4 ${product} tyres (2025) for AED 2,799 including VAT available? I would like to book fitting and check the 20% discount on the full oil change.`,
          `السلام عليكم فرع ${city}، هل يتوفر طقم 4 إطارات ${product} إنتاج 2025 بسعر 2,799 درهم شامل الضريبة؟ أود حجز موعد للتركيب والاستفسار عن خصم 20% على كامل قيمة تغيير الزيت.`)
      : t(`Hello ${city} team, what is the current price and availability of four ${product} tyres (2025)?`,
          `السلام عليكم فرع ${city}، كم سعر طقم 4 إطارات ${product} إنتاج 2025 اليوم؟ وهل هو متوفر؟`);
    return 'https://wa.me/'+number+'?text='+encodeURIComponent(message);
  };
  const body = `<div id="michelin-content" data-now="${now}" data-start="${startsAt}" data-end="${endsAt}" data-active="${active}" class="${active?'selling':'regular'}">
<header><div class="wrap flex">
<a class="kat" href="${root}/"><img alt="Khalid Amin Tyres" src="/images/logo.webp"></a>
<nav><a href="${root}/tyres/michelin/">${t("Michelin tyres","إطارات ميشلان")}</a><a href="#branches">${t("Our branches","فروعنا")}</a><a href="#details">${t("Tyre details","مواصفات الإطار")}</a></nav>
<a id="lang" href="${ar?path:"/ar"+path}" hreflang="${ar?"en-AE":"ar-AE"}">${icons("globe")}<span lang="${ar?"en":"ar"}">${ar?"English":"العربية"}</span></a>
</div></header>
<main id="kat-content" tabindex="-1">
<section id="product">
<div class="hero">
<div class="land"></div>
<div class="wrap scene">
<div class="art"><div class="shadow"></div><img class="tyre" width="500" height="500" src="/michelin/primacy.webp" alt="Michelin Primacy SUV+" fetchpriority="high"></div>
<div class="copy">
<div class="brand flex"><img src="/michelin/michelin.png" alt="Michelin" class="m-logo">${active ? `<div class="flash live">${t("10-day offer","عرض لمدّة 10 أيام")}</div>` : ""}
</div>
<h1><span class="sr">${t("Michelin","ميشلان")} </span><bdi dir="ltr">Primacy SUV<span class="plus">+</span></bdi>
<span class="spec"><bdi dir="ltr">275/60R20 <span>115H</span></bdi><span class="year">${t("Made in 2025","إنتاج 2025")}</span></span></h1>
${active ? `<div class="live purchase" data-price-answer="set-of-four">
<div class="for4">${t("Set of 4 tyres <em>·</em> VAT included","طقم 4 إطارات <em>·</em> شامل الضريبة")}</div>
<div class="price-line flex">
<div class="now flex"><span class="currency">${t("AED","درهم")}</span><bdi dir="ltr">2,799</bdi></div>
<div class="compare"><del>${t("AED 3,300","3,300 درهم")}</del><b>${t("Save AED 501","وفّر 501 درهم")}</b></div>
</div>
</div>` : ""}
${!active ? `<div class="off ended-text">${t("Contact a branch for today’s price and availability.","تواصل مع أحد فروعنا لمعرفة السعر الحالي والتوافر.")}</div>` : ""}
<div class="availability">${icons("pin")}${active ? `${t("Limited stock in Dubai & Sharjah","كميات محدودة في دبي والشارقة")}` : `${t("Dubai & Sharjah","دبي والشارقة")}`}</div>
${active ? `<div class="live ms-actions flex">
<a class="action flex" data-michelin-buy hidden href="#order">${t("Order online","اطلب أونلاين")}${icons("arr")}</a>
<a class="action flex ms-contact" href="#branches">${icons("chat")}${t("WhatsApp","واتساب")}</a>
</div>` : `<a class="action flex" href="#branches">${t("Enquire now","استفسر عن السعر")}${icons("arr")}</a>`}
</div>
${active ? `<div class="clock live"><div class="ends">${icons("watch")}${t("Offer ends in","ينتهي العرض خلال")}</div>
<div role="timer" dir="ltr" class="units"><div><b id="d">${clock[0]}</b>${t("Days","يوم")}</div><div><b id="h">${clock[1]}</b>${t("Hours","ساعة")}</div><div><b id="m">${clock[2]}</b>${t("Min","دقيقة")}</div><div><b id="s">${clock[3]}</b>${t("Sec","ثانية")}</div></div><time class="end-date" datetime="${new Date(endsAt).toISOString()}">${until} · ${t("Dubai time","بتوقيت دبي")}</time></div>` : ""}

</div></div>
${active ? `<div class="benefits live"><div class="wrap inclusions">
<div class="service flex">${icons("wrench")}<b>${t("Free fitting","تركيب مجاناً")}</b></div><div class="service flex">${icons("balance")}<b>${t("Free balancing","ترصيص مجاناً")}</b></div><div class="service flex">${icons("valve")}<b>${t("Free valves","بلف مجاني لكل إطار")}</b></div><div class="bonus flex">${icons("oil")}<div><b>${t("20% off your entire oil change","خصم 20% على كامل قيمة تغيير الزيت")}</b><small>${t("When you have this set of 4 fitted","عند تركيب هذا الطقم من 4 إطارات")}</small></div></div>
</div></div>` : ""}

</section>
${active ? `<section class="live wrap" id="order" data-total-fils="279900" aria-labelledby="ms-order-title" hidden></section>` : ""}
<section class="wrap branches" id="branches">
<div class="kicker">${t("Khalid Amin Tyres","خالد أمين للإطارات")}</div>
<h2>${t("Choose your branch","اختر الفرع الأقرب إليك")}</h2>
<p>${t("Message the team to check stock and arrange a fitting time before you visit.","راسل الفرع لتأكيد التوافر وتحديد موعد التركيب قبل زيارتك.")}</p>
<div class="stores">
<article class="loc">
<div class="flex city"><h3>${t("Sharjah","الشارقة")}</h3>${active ? `<span class="stock live">${t("In stock · Limited","متوفر بكمية محدودة")}</span>` : ""}</div>
<a class="map" href="https://maps.app.goo.gl/LERVNcG3KYdUgw736" rel="noopener noreferrer" target="_blank">${icons("pin")}${t("Industrial Area 4","المنطقة الصناعية 4")} ${icons("out")}</a>
<div class="buttons flex">
<a class="wa flex" href="${ask('971507374697',t('Sharjah','الشارقة'))}" target="_blank" rel="noopener noreferrer">${icons("chat")}${t("WhatsApp Sharjah","واتساب الشارقة")}</a>
<a class="phone" href="tel:+971507374697" dir="ltr">050 737 4697</a>
</div>
</article><article class="loc">
<div class="flex city"><h3>${t("Dubai","دبي")}</h3>${active ? `<span class="stock live">${t("In stock · Limited","متوفر بكمية محدودة")}</span>` : ""}</div>
<a class="map" href="https://maps.app.goo.gl/XTaoALWe5LUrfQPVA" rel="noopener noreferrer" target="_blank">${icons("pin")}${t("Al Manara Street, Al Quoz 1","شارع المنارة، القوز 1")} ${icons("out")}</a>
<div class="buttons flex">
<a class="wa flex" href="${ask('971561615010',t('Dubai','دبي'))}" target="_blank" rel="noopener noreferrer">${icons("chat")}${t("WhatsApp Dubai","واتساب دبي")}</a>
<a class="phone" href="tel:+971561615010" dir="ltr">056 161 5010</a>
</div>
</article></div>
</section>
<section id="details"><div class="wrap detailwrap">
<div class="macro"><img loading="lazy" src="/michelin/tread.webp" alt="Michelin Primacy SUV+"></div>
<div class="detailcopy"><div class="kicker">${t("Tyre details","مواصفات الإطار")}</div>
<h2>${t("Is 275/60R20 right for your SUV?","هل مقاس <bdi dir=\"ltr\">275/60R20</bdi> مناسب لسيارتك؟")}</h2>
<p>${t("Look for <b>275/60R20 115H</b> on the tyre label inside your driver’s door. If you’re unsure, send the branch a photo of the label along with your vehicle’s model, year and trim.","ابحث عن الرمز <bdi dir=\"ltr\">275/60R20 115H</bdi> على ملصق الإطارات عند باب السائق. إذا لم تكن متأكداً، أرسل للفرع صورة الملصق مع طراز سيارتك وسنة الصنع والفئة.")}</p>
<dl><div><dt>${t("Rim size","قطر الجنط")}</dt><dd dir="ltr">20″</dd></div><div><dt>${t("Load index","مؤشر الحمولة")}</dt><dd dir="ltr">115</dd></div><div><dt>${t("Speed rating","رمز السرعة")}</dt><dd dir="ltr">H</dd></div><div><dt>${t("Year made","سنة الإنتاج")}</dt><dd dir="ltr">2025</dd></div></dl>
</div>
</div></section>
<section class="wrap faq">
<h2>${t("Before you book","قبل الحجز")}</h2>
${active ? `<details class="live"><summary>${t("What does AED 2,799 cover?","ماذا يشمل سعر 2,799 درهم؟")}</summary><p>${t("Four Michelin Primacy SUV+ 275/60R20 115H tyres manufactured in 2025. The price includes VAT, fitting, balancing and new valves for all four tyres.","يشمل طقم ميشلان برايمسي <bdi dir=\"ltr\">SUV+ 275/60R20 115H</bdi> من 4 إطارات إنتاج 2025، مع الضريبة والتركيب والترصيص وبلف جديد لكل إطار.")}</p></details><details class="live"><summary>${t("How do I get 20% off an oil change?","كيف أحصل على خصم 20% على تغيير الزيت؟")}</summary><p>${t("Have this set of four tyres fitted during the offer and ask the team for 20% off the full cost of your oil change. The discount applies to the oil change only.","عند تركيب الإطارات الأربعة ضمن العرض، اطلب من الفريق خصم 20% على كامل فاتورة تغيير الزيت. يخص هذا الخصم خدمة تغيير الزيت فقط.")}</p></details><details class="live"><summary>${t("How long is the offer available?","ما مدة العرض؟")}</summary><p>${t("The offer runs for 10 days while stocks last. Check availability with your chosen branch in Dubai or Sharjah before travelling.","يسري العرض لمدة 10 أيام أو حتى نفاد الكمية، أيهما أسبق. تواصل مع فرع دبي أو الشارقة لتأكيد التوافر قبل الزيارة.")}</p></details>` : ""}
<details><summary>${t("What should I send to the branch?","ماذا أرسل للفرع قبل الزيارة؟")}</summary><p>${t("Send your preferred fitting time, a photo of the tyre information label and your vehicle details. The branch will confirm the size and availability.","أرسل الموعد المناسب لك وصورة ملصق الإطارات وبيانات سيارتك ليتأكد الفريق من المقاس والتوافر.")}</p></details>
</section>
</main>
<footer><div class="wrap flex"><strong>Khalid Amin Tyres</strong><a data-link="tyres/michelin/" href="${root}/tyres/michelin/" target="_blank" rel="noopener">${t("All Michelin tyres","كل إطارات ميشلان")}${icons("out")}</a><a data-link="tyres/size/275-60r20/" href="${root}/tyres/size/275-60r20/" target="_blank" rel="noopener">${t("All 275/60R20 tyres","كل إطارات <bdi>275/60R20</bdi>")}${icons("out")}</a></div></footer>
</div>`;
  return {meta, body};
}
