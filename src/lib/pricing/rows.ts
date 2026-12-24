import { axleSet, setTotal, isAxleSingle } from "../../data/staggeredTyres";
import { branchStock, type StockSource } from "../../utils/tyreStock";
import { rimHighlight } from "../rimCollection";

// Keep the read-only projection separate from the product editing form.
export const priceSelect = "id,slug,product_type,title,model,size_display,load_index,speed_rating,manufacture_year,tire_year,price,price_aed,price_visible,brands(name),product_branch_availability(branch_id,availability_status,quantity)";

type Product = StockSource & {
  id: string;
  slug: string;
  product_type: string;
  title: string;
  model?: string | null;
  brands?: { name: string } | null;
  size_display?: string | null;
  load_index?: string | null;
  speed_rating?: string | null;
  manufacture_year?: number | null;
  tire_year?: string | null;
  price?: number | null;
  price_aed?: number | null;
  price_visible?: boolean;
};

function quantity(product: Product, city: "sharjah" | "dubai"): number | null | "out" {
  const state = branchStock(product, city);
  if (!state) return "out";
  if (state === "check") return null;
  return Number(product.product_branch_availability?.find(a => a.branch_id === city)?.quantity);
}

function tyreLabel(brand: string, model: string, title: string) {
  if (!model) return title;
  let label = model.toLowerCase().startsWith(brand.toLowerCase() + " ") ? model : brand + " " + model;
  // Some OE marks only occur in the full title, even for visually identical SKUs.
  const marks = title.match(/\b(?:MO[E1]?|A[O0]|N[A-Z]?\d|T\d|J-LR|LR|ContiSilent|Acoustic|Run Flat|HP5000 MAX)\b|BMW \*/gi) ?? [];
  for (const mark of marks) {
    if (mark === "HP5000 MAX" && model === "HP5000") label += " MAX";
    else if (!label.toLowerCase().includes(mark.toLowerCase())) label += " " + mark;
  }
  return label;
}

function rimLabel(brand: string, model: string, title: string, slug: string) {
  const code = model || title.match(/Stock Code (\d+)/i)?.[1] || slug.match(/^[a-z]+-(\d+)-/i)?.[1];
  if (!code) return title;
  const finish = title.split(" · ")[1];
  const maker = brand.replace(/ Race Wheels$/, "");
  return [maker, code, finish].filter(Boolean).join(" · ");
}

function rating(load = "", speed = "") {
  return speed === "(Y)" ? "(" + load + "Y)" : load + speed;
}

export function priceRows(raw: Product[]) {
  return raw.flatMap(p => {
    const type = p.product_type;
    const amount = setTotal(p);
    if ((type !== "rim" && type !== "tyre") || amount == null) return [];
    const { id, slug } = p;
    const title = p.title.trim().replace(/\s+/g, " ");
    const model = p.model?.trim() || "";
    const brand = p.brands?.name.trim() || title.split(/-Style\b|\s/)[0];
    const year = String(p.manufacture_year || p.tire_year || "");
    const name = year && !title.includes(year) ? title + " · " + year : title;
    const short = type === "rim" ? rimLabel(brand, model, title, slug) : tyreLabel(brand, model, title);
    const kit = type === "tyre" ? axleSet(slug) : undefined;
    const rim4 = type === "rim" && !!rimHighlight(slug);
    const unit = rim4 || kit ? "set" : "each";
    // A staggered kit is already priced per set. Only highlighted rims are
    // stored individually but advertised as four. Quantities stay as recorded.
    const display = (value: number) => Math.round(value * 100) * (rim4 ? 4 : 1) / 100;
    const price = display(amount);
    const secondary = p.price_aed == null ? null : display(Number(p.price_aed));
    const alt = secondary && secondary > 0 && secondary !== price ? secondary : null;
    return [{
      id, slug, name, short, brand, type, size: p.size_display?.trim() || "",
      rating: kit ? kit.axles.map(a => rating(a.load, a.speed)).join(" + ") : rating(p.load_index || "", p.speed_rating || ""),
      year, unit, rim4, axle: isAxleSingle(slug), price, alt, rawPrice: p.price ?? null, rawAlt: p.price_aed ?? null, sharjah: quantity(p, "sharjah"), dubai: quantity(p, "dubai"),
    } as const];
  });
}
