import type { TyreMatch } from "../lib/tyreSizes";
import { localizePath } from "./localizedRoutes";
import { getWhatsAppUrl } from "./whatsapp";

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

export function renderTyreMatches(size: string, matches: TyreMatch[], labels: Labels, isArabic: boolean): string {
  if (!matches.length) return `<p class="text-slate-300">${html(labels.notListed)}</p>`;
  const statuses: Record<string, [string, string]> = {
    in_stock: [labels.inStock, "bg-green-100 text-green-700"],
    limited: [labels.limited, "bg-amber-100 text-amber-700"],
    order_only: [labels.orderOnly, "bg-blue-100 text-blue-700"],
    out_of_stock: [labels.outOfStock, "bg-red-100 text-red-600"],
  };

  return matches.map((product) => {
    const url = localizePath(`/products/${encodeURIComponent(product.slug)}/`, isArabic);
    const price = product.priceVisible && product.price ? product.price.toLocaleString("en-AE") : "";
    const badges = (["sharjah", "dubai"] as const).map((branch) => {
      const [label, tone] = statuses[product.availability[branch]] || [labels.unknown, "bg-slate-200 text-slate-600"];
      return `<span class="rounded-full px-2.5 py-1 text-[11px] font-black ${tone}">${html(labels[branch])}: ${html(label)}</span>`;
    }).join("");
    return `<div class="flex flex-col gap-2">
      <div class="flex items-center justify-between gap-3">
        <bdi dir="ltr" class="text-lg font-black text-white">${html(size)}</bdi>
        ${price ? `<span class="font-black text-amber-300">${isArabic ? `<bdi dir="ltr">${price}</bdi> درهم` : `AED ${price}`}</span>` : ""}
      </div>
      <bdi dir="auto" class="text-xs font-semibold text-slate-300">${html(product.title)}</bdi>
      <div class="flex flex-wrap gap-2">${badges}</div>
      <a href="${html(url)}" class="mt-1 inline-flex w-max rounded-lg bg-white/10 px-3 py-1.5 text-xs font-black text-white hover:bg-white/20">${html(labels.viewProduct)} ${isArabic ? "←" : "→"}</a>
    </div>`;
  }).join('<div class="my-3 h-px bg-white/10"></div>');
}

/** Only the catalogue results pages opt into these cards. Branch/SEO pages retain their existing form. */
export function renderCatalogueTyres(size: string, matches: TyreMatch[], ar: boolean, includeHeading = true): string {
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const branchNames = { sharjah: tr("Sharjah", "الشارقة"), dubai: tr("Dubai", "دبي") };
  const hasStock = (value?: string) => value === "in_stock" || value === "limited";
  const sorted = matches
    .filter((p) => (["sharjah", "dubai"] as const).some((b) => hasStock(p.availability[b])))
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  const safeImage = (image: string): string =>
    /^\/(?![\/\\])/.test(image) || /^https:\/\/[^\s]+$/i.test(image) ? image : "";
  const amount = (price: number) => price.toLocaleString("en-AE", { maximumFractionDigits: 2 });
  const aed = (price: number) => ar
    ? `<bdi dir="ltr">${amount(price)}</bdi> درهم`
    : `AED ${amount(price)}`;

  function links(product?: TyreMatch) {
    const message = product
      ? [
          tr("Hi, please confirm the price and availability of this tyre:", "مرحباً، يرجى تأكيد سعر وتوفر هذا الإطار:"),
          product.title,
          tr("Size: ", "المقاس: ") + size,
          product.year ? tr("Production year: ", "سنة الصنع: ") + product.year : "",
        ].filter(Boolean).join("\n")
      : tr("Hi, do you have tyres in size ", "مرحباً، هل تتوفر لديكم إطارات بمقاس ") + size + tr("?", "؟");
    return `<div class="grid grid-cols-2 gap-2">${(["sharjah", "dubai"] as const).map((branch) =>
      `<a class="rounded-lg bg-amber-400 px-2 py-3 text-center text-xs font-black text-slate-950 transition hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300" href="${html(getWhatsAppUrl(branch, message))}" target="_blank" rel="noopener noreferrer" aria-label="${tr("Ask on WhatsApp: ", "استفسر عبر واتساب: ")}${branchNames[branch]}">${branchNames[branch]}</a>`
    ).join("")}</div>`;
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
    const imageIsIllustrative = /illustrat|representative|placeholder|توضيحي/i.test(p.imageAlt || "");
    return `<article class="space-y-3 rounded-2xl border border-white/10 bg-[#0e0e14] p-3 text-white">
      <div class="flex items-start gap-3">
        ${image ? `<a href="${html(url)}" class="w-20 shrink-0 rounded-lg bg-[#1a1a22] p-1 sm:w-24">
          <img src="${html(image)}" alt="${html(ar ? p.title : p.imageAlt || p.title)}" width="96" height="96" class="aspect-square w-full rounded-lg object-contain" loading="lazy" decoding="async">
          ${imageIsIllustrative ? `<span class="block text-center text-xs text-slate-300">${tr("Model illustration", "صورة توضيحية")}</span>` : ""}
        </a>` : ""}
        <div class="min-w-0 flex-1">
          <a href="${html(url)}" class="block break-words text-sm font-black hover:text-amber-300 hover:underline"><bdi>${html(p.title)}</bdi></a>
          <p class="mt-1 text-xs font-semibold text-slate-300"><bdi dir="ltr">${html(size)}</bdi></p>
          <p class="mt-1 text-xs font-bold text-slate-300">${p.year ? `${tr("Production year:", "سنة الصنع:")} <bdi dir="ltr">${p.year}</bdi>` : tr("Ask the branch for the production year", "اسأل الفرع عن سنة الصنع")}</p>
          ${hasPrice ? `<p class="mt-2 text-sm font-black text-amber-300">${aed(price)} / ${tr("tyre", "إطار")}</p><p class="text-xs text-slate-300">${tr("Set of 4:", "طقم 4 إطارات:")} ${aed(price * 4)}</p>` : `<p class="mt-2 text-sm font-bold text-amber-300">${tr("Ask for price", "استفسر عن السعر")}</p>`}
        </div>
      </div>
      <p class="text-xs text-slate-300">${tr("Confirm availability, fitting, balancing and VAT with the branch.", "أكد التوفر والتركيب والترصيص والضريبة مع الفرع.")}</p>
      <p class="text-xs font-bold">${tr("Ask on WhatsApp", "استفسر عبر واتساب")}</p>
      ${links(p)}
    </article>`;
  }).join("");
}
