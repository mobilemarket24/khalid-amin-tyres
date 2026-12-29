import { branchTyrePackage } from "./branchTyrePackage";
import { setContents, setStockLabel, axleInfo, axleMark, matchedKit } from "../data/staggeredTyres";
import { setSummary, stockLabel, stockTone } from "./tyreStock";
import { candidates, compareUrl, isCatalogueTyreAvailable, pairSummary } from "./tyreComparison";
export { isCatalogueTyreAvailable };
import type { TyreMatch } from "../lib/tyreSizes";
import { localizePath } from "./localizedRoutes";
import { getWhatsAppUrl } from "./whatsapp";
import { arabicProductValue, arabicWarranty } from "./productArabic";

interface Labels {
  notListed: string;
  inStock: string;
  limited: string;
  orderOnly: string;
  outOfStock: string;
  unknown: string;
  sharjah: string;
  dubai: string;
  viewProduct: string;
}

function html(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function productName(product: TyreMatch, ar: boolean): string {
  const kit = matchedKit(product.slug);
  return kit ? (ar ? kit.nameAr : kit.name) : product.title;
}

export function renderTyreMatches(size: string, matches: TyreMatch[], labels: Labels, isArabic: boolean): string {
  if (!matches.length) return `<p class="text-slate-300">${html(labels.notListed)}</p>`;
  return matches.map((product) => {
    const url = localizePath(`/products/${encodeURIComponent(product.slug)}/`, isArabic);
    const price = product.kit?.total ? product.kit.total.toLocaleString("en-AE") + (isArabic ? " للطقم" : " / set") : product.priceVisible && product.price ? product.price.toLocaleString("en-AE") : "";
    const axle = axleInfo(product.slug);
    const pair = axle && product.priceVisible && product.price ? pairSummary(product, Number(product.price), isArabic, n => isArabic ? n.toLocaleString("en-AE")+" درهم" : "AED "+n.toLocaleString("en-AE")) : "";
    const badges = (["sharjah", "dubai"] as const).map((branch) => {
      const label = product.kit && product.stock[branch]==="set" ? setStockLabel(isArabic) : stockLabel(product.stock[branch], isArabic, product.availability[branch]);
      const tone = stockTone(product.stock[branch], product.availability[branch]);
      return `<span class="rounded-full px-2.5 py-1 text-[11px] font-black ${tone}">${html(labels[branch])}: ${html(label)}</span>`;
    }).join("");
    return `<div class="flex flex-col gap-2">
      <div class="flex items-center justify-between gap-3">
        <bdi dir="ltr" class="text-lg font-black text-white">${html(product.kit ? setContents(product.kit,isArabic) : size)}</bdi>
        ${price ? `<span class="font-black text-amber-300">${isArabic ? `<bdi dir="ltr">${price}</bdi> درهم` : `AED ${price}`}</span>` : ""}
      </div>
      ${pair ? `<span class="text-sm text-white">${isArabic ? "إطاران" : "Two tyres"} · ${html(pair)}</span>` : ""}
      <bdi dir="auto" class="text-xs font-semibold text-slate-300">${html(productName(product, isArabic))}${product.kit && product.year ? " · "+product.year : ""}</bdi>
      <div class="flex flex-wrap gap-2">${badges}</div>
      <a href="${html(url)}" class="mt-1 inline-flex w-max rounded-lg bg-white/10 px-3 py-1.5 text-xs font-black text-white hover:bg-white/20">${html(labels.viewProduct)} ${isArabic ? "←" : "→"}</a>
    </div>`;
  }).join('<div class="my-3 h-px bg-white/10"></div>');
}

/** The catalogue results pages use the same visual layout as the brand cards. */
export function renderCatalogueTyres(size: string, matches: TyreMatch[], ar: boolean, includeHeading = true, sameSizeCount?: number): string {
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const branchNames = { sharjah: tr("Sharjah", "الشارقة"), dubai: tr("Dubai", "دبي") };
  const sorted = candidates(matches);
  const singles = sorted.filter(item=>!item.kit).length;
  const groupSize = sameSizeCount ?? singles;
  const safeImage = (image: string): string =>
    /^\/(?![\/\\])/.test(image) || /^https:\/\/[^\s]+$/i.test(image) ? image : "";
  const amount = (price: number) => price.toLocaleString("en-AE", { maximumFractionDigits: 2 });
  const aed = (price: number) => ar
    ? `<bdi dir="ltr">${amount(price)}</bdi> درهم`
    : `AED ${amount(price)}`;

  function links(product?: TyreMatch) {
    const message = product
      ? [
          product.kit ? tr("Please confirm the price and availability of this full set.", "يرجى تأكيد سعر الطقم الكامل وتوفّره.")
            : tr("Hi, please confirm the price and availability of this tyre:", "مرحباً، يرجى تأكيد سعر وتوفر هذا الإطار:"),
          productName(product, ar), product.kit ? setContents(product.kit,ar) : tr("Size: ", "المقاس: ") + size,
          product.year ? tr("Production year: ", "سنة الصنع: ") + product.year : "",
        ].filter(Boolean).join("\n")
      : tr("Hi, do you have tyres in size ", "مرحباً، هل تتوفر لديكم إطارات بمقاس ") + size + tr("?", "؟");
    return `<div class="${product ? "grid gap-2" : "grid grid-cols-2 gap-2"}">${(["sharjah", "dubai"] as const).map((branch) => {
      const label = tr("Ask on WhatsApp: ", "استفسر عبر واتساب: ") + branchNames[branch];
      const status = product?.kit && product.stock[branch]==="set" ? setStockLabel(ar) : product ? stockLabel(product.stock[branch], ar, product.availability[branch]) : "";
      const tone = product ? stockTone(product.stock[branch], product.availability[branch]) : "";
      const visual = product && branch === "dubai" ? "bg-slate-900 text-white hover:bg-slate-800" : "bg-amber-400 text-slate-950 hover:bg-amber-300";
      const text = product ? tr("WhatsApp ", "واتساب ") + branchNames[branch] : branchNames[branch];
      return `<a class="flex items-center ${product ? "justify-between" : "justify-center"} gap-2 rounded-xl px-4 py-3 text-sm font-black transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${visual}" href="${html(getWhatsAppUrl(branch, message))}" target="_blank" rel="noopener noreferrer" aria-label="${html(product ? label + " (" + status + ")" : label)}">
        ${html(text)}${product ? `<span class="rounded-full px-2.5 py-1 text-[11px] font-black ${tone}">${html(status)}</span>` : ""}
      </a>`;
    }).join("")}</div>`;
  }

  const heading = includeHeading ? `<h3 class="text-base font-black text-white">${tr("Tyres in", "الإطارات بمقاس")} <bdi dir="ltr">${html(size)}</bdi></h3>` : "";
  if (!sorted.length) {
    return heading + `<div class="rounded-2xl border border-white/10 bg-[#0e0e14] p-3 text-white">
      <p class="mb-3 text-sm">${tr("No matching tyres are shown online. Ask either branch about availability.", "لا تظهر إطارات مطابقة على الموقع. استفسر من أحد الفرعين عن التوفر.")}</p>
      ${links()}
    </div>`;
  }

  return heading + sorted.map((p) => {
    const image = safeImage(p.image);
    const url = localizePath(`/products/${encodeURIComponent(p.slug)}/`, ar);
    const price = p.priceVisible ? Number(p.price) : 0;
    const hasPrice = Number.isFinite(price) && price > 0;
    const terms = hasPrice && branchTyrePackage(p, ar);
    const axle = axleInfo(p.slug);
    const name = productName(p, ar);
    const fullSet = axle?.kitSlug && sorted.find(item => item.kit && item.slug === axle.kitSlug && item.year === axle.year && p.year === axle.year);
    const axleLabel = axle?.side === "front" ? tr("Front","أمامي") : tr("Rear","خلفي");
    const brand = p.brandName || tr("Tyre", "إطار");
    const logo = safeImage(p.brandLogo || "");
    const warranty = p.warranty ? (ar ? arabicWarranty(p.warranty) : p.warranty) : "";
    const specs: [string, string | number | undefined, string][] = [
      [tr("Origin", "المنشأ"), p.origin, "bg-slate-100 text-slate-700"],
      [tr("Vehicle", "المركبة"), p.vehicle, "bg-blue-50 text-blue-800"],
      [tr("Usage", "الاستخدام"), p.season, "bg-purple-50 text-purple-800"],
      [tr("Load", "الحمولة"), p.kit ? undefined : p.load, "bg-slate-100 text-slate-700"],
      [tr("Speed", "السرعة"), p.kit ? undefined : p.speed, "bg-slate-100 text-slate-700"],
    ];
    const badges = specs.filter(([, value]) => Boolean(value)).map(([label, value, tone]) => `<span class="rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wide ${tone}">${html(label)}: <bdi>${html(ar ? arabicProductValue(value) : String(value))}</bdi></span>`).join("");
    const loadFlat = p.runFlat ? `<span class="rounded-full bg-red-50 px-3 py-1 text-[11px] font-black text-red-700">${tr("Run flat", "ران فلات")}</span>` : "";
    return `<article class="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div class="flex items-center justify-between gap-2 px-5 pt-4">
        ${logo ? `<img data-card-brand-logo src="${html(logo)}" alt="${html(brand)}" width="105" height="24" class="h-6 w-auto max-w-[105px] object-contain" loading="lazy" decoding="async">` : `<span class="text-sm font-black uppercase tracking-widest">${html(brand)}</span>`}
        ${p.kit ? `<span class="font-bold text-xs">${tr("Full set","طقم كامل")}${p.year ? " · "+p.year : ""}</span>` : singles > 1
          ? `<label class="tc-select"><input type="checkbox" data-compare-item value="${html(p.slug)}" aria-label="${html(tr("Compare ", "قارن ") + p.title)}"> ${tr("Compare", "قارن")}</label>`
          : groupSize > 1
            ? `<a class="tc-select" href="${html(compareUrl(ar, size, groupSize, p.slug))}">${tr("Compare size", "قارن المقاس")}</a>`
            : `<span class="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-amber-800">${tr("Tyre", "إطار")}</span>`}
      </div>
      <div class="relative mt-1 px-5">
        ${image ? `<a href="${html(url)}" class="block h-44 overflow-hidden">
          <img src="${html(image)}" alt="${html(ar ? name : p.imageAlt || name)}" width="480" height="480" class="h-full w-full object-contain transition duration-500 group-hover:scale-105" loading="lazy" decoding="async">
        </a>` : `<div class="grid h-44 place-items-center rounded-lg bg-slate-50 text-sm font-semibold text-slate-600">${tr("Photo not available", "الصورة غير متوفرة")}</div>`}
        ${warranty ? `<span class="absolute bottom-1 start-5 rounded-md bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white">${html(warranty)}</span>` : ""}
      </div>
      <div class="flex flex-1 flex-col px-5 pb-4 pt-3">
        <a href="${html(url)}" class="block break-words text-xs font-black uppercase tracking-wide text-slate-600 transition hover:text-amber-700"><bdi>${html(name)}</bdi></a>
        <div class="mt-1 flex flex-wrap items-baseline justify-between gap-2">
          ${p.kit ? `<div class="font-bold text-sm">${p.kit.axles.map((a,i) => `<p>${i ? tr("Rear","خلف") : tr("Front","أمام")} <bdi dir="ltr">2 × ${html(axleMark(a))}</bdi></p>`).join("")}</div>` : `<span class="font-bold text-sm">${axle ? axleLabel+" · " : ""}<bdi dir="ltr" class="text-2xl font-black leading-none tracking-tight text-slate-900">${html(size)}</bdi></span>`}
          <span class="text-xs font-bold text-slate-600">${p.year ? `${tr("Production year:", "سنة الصنع:")} <bdi dir="ltr">${p.year}</bdi>` : tr("Ask for year", "استفسر عن سنة الصنع")}</span>
        </div>
        ${badges || loadFlat ? `<div class="mt-3 flex flex-wrap gap-1.5">${badges}${loadFlat}</div>` : ""}
        <div class="mt-3 border-t border-slate-100 pt-3">
          ${p.kit ? `<a href="${html(url)}" data-axle-price class="block text-sm font-bold">
            <span>${tr("2 front + 2 rear", "٢ أمامي + ٢ خلفي")}</span>
            <span class="mt-1 block text-lg font-black underline">${p.kit.total ? aed(p.kit.total)+" · " : ""}${tr("View full set","عرض الطقم الكامل")}</span>
          </a>` : hasPrice ? `<p class="text-xl font-black text-slate-900">${aed(price)} <span class="text-xs font-bold text-slate-600">/ ${tr("tyre", "إطار")}</span></p><p class="text-xs text-slate-600">${axle ? tr("Two tyres", "إطاران")+" · "+pairSummary(p,price,ar,aed) : tr("Set of 4:", "طقم 4 إطارات:")+" "+setSummary(p.stock,price,ar,aed)}</p>` : `<p class="text-sm font-bold text-slate-800">${tr("Ask for price", "استفسر عن السعر")}</p>`}
          ${fullSet ? `<a data-axle-kit class="mt-2 block text-sm font-bold underline" href="${html(localizePath(`/products/${encodeURIComponent(fullSet.slug)}/`, ar))}">${tr("View full set","عرض الطقم الكامل")} · ${fullSet.year}</a>` : ""}
          <p${terms ? " data-included-services" : ""} class="mt-2 text-xs font-bold text-amber-800">${terms ? html(terms) : tr("Free tyre fitting and wheel balancing", "تركيب الإطارات وترصيص العجلات مجاناً")}</p>
        </div>
        <div class="mt-auto pt-4">${links(p)}</div>
      </div>
    </article>`;
  }).join("");
}
