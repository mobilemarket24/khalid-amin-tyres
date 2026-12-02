import type { TyreMatch } from "../lib/tyreSizes";
import { getBranchStock, branchStockLabel, branchStockTone } from "./branchStock";
import { localizePath } from "./localizedRoutes";

interface Labels {
  notListed: string;
  sharjah: string;
  dubai: string;
  viewProduct: string;
}

function html(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

export function renderTyreMatches(size: string, matches: TyreMatch[], labels: Labels, isArabic: boolean): string {
  if (!matches.length) return `<p class="text-slate-300">${html(labels.notListed)}</p>`;
  return matches.map((product) => {
    const url = localizePath(`/products/${encodeURIComponent(product.slug)}/`, isArabic);
    const price = product.priceVisible && product.price ? product.price.toLocaleString("en-AE") : "";
    const badges = (["sharjah", "dubai"] as const).map((branch) => {
      const stock = product.availability[branch] ?? getBranchStock();
      return `<span class="rounded-full px-2.5 py-1 text-[11px] font-black ${branchStockTone(stock)}">${html(labels[branch])}: ${html(branchStockLabel(stock, isArabic))}</span>`;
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
