import type { TyreMatch } from "../lib/tyreSizes";
import { localizePath } from "./localizedRoutes";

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
