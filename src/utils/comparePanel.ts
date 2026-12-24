import { catalogueHref, readCatalogueUrl } from "./catalogueState.mjs";
import type { BranchKey } from "../data/business";
import { checkSet, setLocation, stockLabel } from "./tyreStock";
import type { TyreMatch } from "../lib/tyreSizes";
import { arabicProductValue, arabicWarranty } from "./productArabic";
import { localizePath } from "./localizedRoutes";
import { MAX_COMPARE, comparePairs, comparisonPrices, initialSelection, totalStock } from "./tyreComparison";
import { getWhatsAppUrl } from "./whatsapp";

type Value = string | number | undefined | null;
function add<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text?: string) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  parent.append(node);
  return node;
}

export function setupComparison(size: string, choices: TyreMatch[], ar: boolean, links: NodeListOf<HTMLAnchorElement>) {
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const root = document.querySelector<HTMLElement>("[data-comparison]")!;
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const dialog = get<HTMLDialogElement>("dialog");
  const table = get<HTMLTableElement>("table");
  const scroller = get(".tc-scroll");
  const tray = get("[data-compare-tray]");
  const go = get<HTMLButtonElement>("[data-compare-go]");
  const all = get<HTMLButtonElement>("[data-compare-all]");
  const differences = get<HTMLInputElement>("[data-differences]");
  const checkboxes = document.querySelectorAll<HTMLInputElement>("[data-compare-item]");
  const query = readCatalogueUrl(location.href).searchParams;
  const auto = query.get("compare");
  let visible = choices;
  let scope: BranchKey | "all" = "all";
  const price = (value: number) => value.toLocaleString("en-AE", { maximumFractionDigits: 2 });
  let picked = initialSelection(choices, auto || query.get("pick"));
  get("[data-compare-size-label]").textContent = size;

  function updateTools() {
    const canCompareAll = visible.length <= MAX_COMPARE;
    root.hidden = visible.length < 2;
    all.hidden = !canCompareAll;
    all.textContent = t("Compare all", "قارن الكل") + " (" + visible.length + ")";
    get("[data-compare-guide]").textContent = canCompareAll
      ? t("Or select tyres below", "أو حدد الإطارات أدناه")
      : t("Select two or three tyres to compare.", "اختر إطارين أو ثلاثة للمقارنة.");
  }
  updateTools();

  // Preserve the exact picks on language change, bookmarking and back from
  // checkout. Never trust URL data for names, prices or inventory.
  function updateUrl() {
    const url = readCatalogueUrl(location.href);
    function setState(target: URL) {
      target.searchParams.delete("pick");
      target.searchParams.delete("compare");
      if (picked.length) target.searchParams.set(dialog.open ? "compare" : "pick", picked.map(p => p.slug).join(","));
    }
    setState(url);
    const next = catalogueHref(url);
    if (next !== location.href) history.replaceState(history.state, "", next);
    for (const link of links) {
      const other = readCatalogueUrl(link.href);
      setState(other);
      link.href = catalogueHref(other);
    }
  }

  function refresh() {
    const n = picked.length;
    for (const box of checkboxes) {
      box.checked = picked.some(item => item.slug === box.value);
      box.disabled = !box.checked && n >= MAX_COMPARE;
    }
    tray.hidden = !n;
    go.disabled = n < 2;
    go.textContent = t("Compare", "قارن") + " (" + n + ")";
    get("[data-compare-status]").textContent = n === 1
      ? t("Select one more", "اختر إطاراً آخر")
      : n === MAX_COMPARE ? t("3 of 3 selected", "اخترت 3 من 3") : size;
    updateUrl();
  }

  function filterRows() {
    let count = 0;
    for (const row of table.tBodies[0].rows) {
      row.hidden = differences.checked && row.dataset.same === "true";
      if (!row.hidden) count++;
    }
    get("[data-compare-equal]").hidden = count > 0;
    scroller.scrollTop = 0;
  }

  function showSwipeHint() {
    get("[data-swipe]").hidden = scroller.scrollWidth <= scroller.clientWidth + 1;
  }

  function draw() {
    table.replaceChildren();
    const prices = comparisonPrices(picked, scope);
    const pairs = comparePairs(picked);
    const header = table.createTHead().insertRow();
    add(header, "th", t("Tyre", "الإطار")).scope = "col";
    picked.forEach((p, i) => {
      const th = add(header, "th");
      th.scope = "col";
      const href = localizePath("/products/" + encodeURIComponent(p.slug) + "/", ar);
      const branch = scope === "all" ? null : scope;
      const title = add(th, "a");
      title.href = catalogueHref(href, {branch});
      title.className = "tc-product";
      const picture = add(title, "div");
      if (/^https:\/\/[^\s]+$|^\/(?![\/\\])/i.test(p.image)) {
        const img = add(picture, "img");
        img.alt = "";
        img.src = p.image;
        img.onerror = () => { picture.textContent = p.brandName || "—"; };
        if (/illustrat|representative|placeholder|توضيحي/i.test(p.imageAlt || "")) {
          add(picture, "small", t("Illustration", "توضيحية"));
        }
      } else picture.textContent = p.brandName || "—";
      add(title, "bdi", p.title).dir = "auto";
      const remove = add(th, "button", "×");
      remove.type = "button";
      remove.className = "tc-remove";
      remove.setAttribute("aria-label", t("Remove ", "إزالة ") + p.title);
      remove.onclick = () => {
        picked = picked.filter(other => other.slug !== p.slug);
        if (picked.length < 2) edit();
        else {
          draw();
          get("[data-compare-close]").focus();
        }
        refresh();
      };
      const canOrder = root.dataset.orders === "on" && prices[i].unit !== null;
      const action = add(th, "a", canOrder ? t("Order tyre", "اطلب الإطار") : t("View tyre", "عرض الإطار"));
      action.href = catalogueHref(href + (canOrder ? "#order" : ""), {branch});
      action.className = "tc-gold";
      action.setAttribute("aria-label", action.textContent + " · " + p.title);
    });

    const body = table.createTBody();
    function row(key: string, label: string, values: Value[], format = (v: string) => v) {
      const tr = body.insertRow();
      const texts = values.map(v => v == null || v === "" ? "—" : format(String(v)));
      tr.dataset.field = key;
      const same = new Set(texts.map((value, i) => {
        if (key !== "total") return value;
        if (prices[i].total === null) return prices[i].unit === null ? value : checkSet(ar);
        return scope === "all" ? value + setLocation(totalStock(picked[i], pairs), ar) : value;
      })).size === 1;
      tr.dataset.same = String(same);
      add(tr, "th", label).scope = "row";
      texts.forEach((value, i) => {
        const cell = tr.insertCell();
        const printed = add(cell, "bdi", value);
        if (value === "—") cell.className = "tc-unknown";
        if (key === "unit" || key === "total" || key === "delta") {
          printed.dir = "ltr";
          if (prices[i].lowest && (key === "unit" || prices[i].difference !== null)) cell.className = "tc-low";
          if (key === "total" && prices[i].unit !== null && prices[i].total === null) {
            printed.dir = "auto";
            printed.textContent = checkSet(ar);
          }
          if (key === "total" && scope === "all" && prices[i].total !== null) {
            const city = setLocation(totalStock(picked[i], pairs), ar);
            if (city) add(cell, "small", " · " + city);
          }
          if (key === "unit" && prices[i].lowest) add(cell, "small", t("Lowest listed", "أقل سعر معروض"));
        } else if (key === "dubai" || key === "sharjah") {
          if (picked[i].stock[key] === "set") cell.className = "tc-stock";
        } else if (!same && value !== "—") cell.className = "tc-changed";
      });
    }
    const translate = (v: string) => ar ? arabicProductValue(v) : v;
    const money = (v: string) => price(Number(v));
    row("unit", t("Per tyre", "سعر الإطار"), prices.map(p => p.unit), money);
    row("total", pairs ? t("Two tyres", "إطاران") : t("Set of 4", "طقم 4 إطارات"), prices.map(p => p.total), money);
    if (prices.some(p => p.difference !== null && p.lowest)) {
      row("delta", pairs ? t("Extra for 2 vs lowest", "فرق سعر الإطارين عن الأقل") : t("Extra for 4 vs lowest", "فرق الطقم عن الأقل"), prices.map(p => p.difference), v => v === "0" ? "0" : "+" + money(v));
    }
    row("year", t("Year made", "سنة الصنع"), picked.map(p => p.year));
    row("load", t("Load index", "مؤشر الحمولة"), picked.map(p => p.load));
    row("speed", t("Speed rating", "رمز السرعة"), picked.map(p => p.speed));
    if (picked.some(p => p.xl)) row("xl", t("Extra load", "حمولة معززة"), picked.map(p => p.xl ? "XL" : null));
    if (picked.some(p => p.runFlat)) row("runFlat", t("Run flat", "ران فلات"), picked.map(p => p.runFlat ? t("Yes", "نعم") : null));
    if (picked.some(p => p.season)) row("use", t("Usage", "الاستخدام"), picked.map(p => p.season), translate);
    if (picked.some(p => p.vehicle)) row("vehicle", t("Vehicle", "المركبة"), picked.map(p => p.vehicle), translate);
    if (picked.some(p => p.origin)) row("origin", t("Origin", "بلد المنشأ"), picked.map(p => p.origin), translate);
    if (picked.some(p => p.warranty)) row("warranty", t("Warranty", "الضمان"), picked.map(p => p.warranty), v => ar ? arabicWarranty(v) : v);
    for (const branch of ["sharjah", "dubai"] as const) {
      row(branch, branch === "sharjah" ? t("Sharjah", "الشارقة") : t("Dubai", "دبي"),
        picked.map(p => stockLabel(p.stock[branch], ar, p.availability[branch])));
    }

    const message = [
      t("Hi, please compare these tyres and confirm fitment, price and stock.", "مرحباً، أرجو مقارنة هذه الإطارات وتأكيد الملاءمة والسعر والتوفر."),
      size,
      ...picked.map((p, i) => {
        const amount = prices[i].unit;
        return [p.title, p.year && !p.title.includes(String(p.year)) ? p.year : "",
          amount === null ? "" : t("AED " + price(amount) + " per tyre", price(amount) + " درهم للإطار")].filter(Boolean).join(" · ");
      }),
    ].join("\n");
    for (const link of root.querySelectorAll<HTMLAnchorElement>("[data-compare-wa]")) {
      link.href = getWhatsAppUrl(link.dataset.compareWa === "sharjah" ? "sharjah" : "dubai", message);
    }
    filterRows();
    scroller.scrollLeft = 0;
    showSwipeHint();
  }

  function open() {
    if (picked.length < 2) return;
    differences.checked = false;
    dialog.showModal();
    draw();
    refresh();
  }

  function edit() {
    dialog.close();
    const shown = [...checkboxes].filter(el => visible.some(p => p.slug === el.value));
    const next = shown.find(el => !el.checked && !el.disabled) || shown[0];
    next?.focus({ preventScroll: true });
    next?.scrollIntoView({ block: "center" });
  }

  for (const input of checkboxes) {
    input.onchange = () => {
      picked = visible.filter(p => [...checkboxes].some(el => el.checked && el.value === p.slug)).slice(0, MAX_COMPARE);
      refresh();
    };
  }
  all.onclick = () => { if (visible.length <= MAX_COMPARE) { picked = visible.slice(); open(); } };
  go.onclick = open;
  get("[data-compare-reset]").onclick = () => { picked = []; refresh(); };
  get("[data-compare-edit]").onclick = edit;
  get("[data-compare-close]").onclick = () => dialog.close();
  differences.onchange = filterRows;
  dialog.onclose = updateUrl;
  window.addEventListener("resize", () => { if (dialog.open) showSwipeHint(); });
  if (auto && picked.length >= 2) open();
  else refresh();

  // The size landing page can narrow the same catalogue by branch and sets.
  return (branch: BranchKey | "all", slugs: ReadonlySet<string>) => {
    scope = branch;
    visible = choices.filter(item => slugs.has(item.slug));
    picked = picked.filter(item => visible.includes(item));
    for (const box of checkboxes) {
      const label = box.closest("label");
      if (label) label.hidden = visible.length < 2;
    }
    updateTools();
    refresh();
    if (dialog.open) draw();
  };
}
