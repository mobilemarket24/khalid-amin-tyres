import { catalogueHref, readCatalogueUrl } from "./catalogueState.mjs";
import { documents, vehicleFitments as cars, type FactoryOption } from "../data/vehicleFitments";
import { getWhatsAppUrl } from "./whatsapp";
import { sizePath } from "./sizePages";

type Stock = Record<string, { count: number, price: number | null }>;

export function startFinder() {
  const ar = document.documentElement.lang === "ar";
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  const stock: Stock = JSON.parse(el("catalogue").textContent || "{}");
  const fields = ["make", "model", "year", "grade"].map(id => el<HTMLSelectElement>(id));
  const [make, model, year, grade] = fields;
  const manual = el<HTMLInputElement>("manual");
  const language = el<HTMLAnchorElement>("language");
  const languagePath = language.pathname;
  const result = el("result");
  const buttons = document.querySelectorAll<HTMLButtonElement>("[data-example]");
  const choose = t("Select", "اختر");
  const labels = [choose, choose, choose, t("Select version", "اختر الفئة")];
  const front = t("Front", "أمام");
  const rear = t("Rear", "خلف");
  const together = t("Front & rear", "أمام وخلف");
  const vehicle = () => [make.value, model.value, year.value].filter(Boolean).join(" ");
  const candidates = () => cars.filter(c => c.make === make.value && c.model === model.value && c.years.includes(Number(year.value)));
  const selected = () => candidates().find(c => c.id === grade.value);
  const axles = (c: FactoryOption) => c.rear
    ? [[front, c.front, c.frontSpec], [rear, c.rear, c.rearSpec]] as const
    : [[together, c.front, c.frontSpec]] as const;
  function dimensions(c: FactoryOption) {
    return axles(c).map(([label, size, spec]) => [label, size, spec].filter(Boolean).join(" ")).join("  ·  ");
  }
  function add<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, name: K, content = "") {
    const node = document.createElement(name);
    node.textContent = content;
    parent.append(node);
    return node;
  }

  function updateContact() {
    const row = selected();
    const message = [
      row ? t("Hi, please check fitting, availability, price and any approved alternatives for my car.",
              "مرحباً، أرجو تأكيد ملاءمة المقاس والتوفر والسعر والبدائل المعتمدة لسيارتي.")
          : t("Hi, please help me identify my factory tyre size.", "مرحباً، أرجو مساعدتي في معرفة المقاس الأصلي لإطارات سيارتي."),
      manual.value.trim() || vehicle(),
      row?.trim,
      row ? dimensions(row) : "",
    ].filter(Boolean).join("\n");
    for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-branch]")) {
      link.href = getWhatsAppUrl(link.dataset.branch === "sharjah" ? "sharjah" : "dubai", message);
    }
  }

  function drawAxle(label: string, size: string, spec?: string) {
    const section = add(el("axles"), "section");
    const sizeBox = add(section, "div");
    add(sizeBox, "small", label);
    add(sizeBox, "strong", size).dir = "ltr";
    if (spec) add(sizeBox, "bdi", spec).dir = "ltr";
    const item = stock[size];
    if (!item?.count) {
      add(section, "p", t("No stock shown online. Ask either branch for this size.", "لا يظهر مخزون بهذا المقاس على الموقع. استفسر من أحد الفرعين."));
      return;
    }
    const offer = add(section, "div");
    const link = add(offer, "a", t("Shop this size", "تسوّق هذا المقاس") + " (" + item.count + ")");
    link.href = sizePath(ar, size);
    if (item.price) {
      const price = item.price.toLocaleString("en-AE");
      add(offer, "small", t("From AED " + price + " per tyre", "ابتداءً من " + price + " درهماً للإطار"));
    }
  }

  function draw(row: FactoryOption) {
    el("vehicle").textContent = vehicle();
    el("version").textContent = row.trim;
    el<HTMLAnchorElement>("source").href = documents[row.source];
    el("axles").replaceChildren();
    for (const [label, size, spec] of axles(row)) drawAxle(label, size, spec);
    const other = el<HTMLDetailsElement>("other");
    other.open = false;
    el("variants").replaceChildren();
    const groups = new Map<string, string[]>();
    for (const c of candidates()) {
      if (c.front === row.front && c.rear === row.rear) continue;
      const key = dimensions(c);
      groups.set(key, [...(groups.get(key) || []), c.trim]);
    }
    other.hidden = groups.size === 0;
    for (const [sizes, trims] of groups) {
      const line = add(el("variants"), "div");
      add(line, "strong", sizes);
      add(line, "small", trims.join(" / ")).dir = "ltr";
    }
  }

  function render() {
    const row = selected();
    const options = candidates();
    result.hidden = !row;
    if (row) draw(row);
    el("choices").hidden = !!row || !options.length;
    el("versions").replaceChildren();
    if (!row) for (const c of options) {
      const entry = add(el("versions"), "button");
      add(entry, "b", c.trim).dir = "ltr";
      add(entry, "span", dimensions(c));
      entry.onclick = () => {
        grade.value = c.id;
        render();
        result.scrollIntoView({block: "nearest"});
      };
    }
    el("custom").hidden = !!row;
    el("ask").textContent = row ? t("Check with a branch", "تأكد من الفرع") : t("Can’t find your car or trim?", "لم تجد سيارتك أو فئتها؟");
    el("hint").textContent = row
      ? t("Your vehicle and sizes will be included in the message.", "سنضيف بيانات سيارتك والمقاسات إلى الرسالة.")
      : t("Send a photo of the tyre label inside the driver’s door on WhatsApp.", "أرسل صورة ملصق الإطارات داخل باب السائق عبر واتساب.");
    if (row) manual.value = "";
    updateContact();
    buttons.forEach(b => b.setAttribute("aria-pressed", String(row?.id === b.dataset.example && year.value === b.dataset.year)));
    const choices = { vehicle:row?.id ?? null, year:row ? year.value : null };
    language.href = catalogueHref(languagePath, choices);
    const next = catalogueHref(location.href, choices);
    if (location.href !== next) history.replaceState(history.state, "", next);
  }

  function fill(i: number, values: string[], preset?: string, names?: string[]) {
    const field = fields[i];
    field.replaceChildren(new Option(labels[i], ""));
    for (const [j, id] of [...new Set(values)].entries()) field.add(new Option(names?.[j] || id, id));
    field.disabled = !values.length;
    if (preset && values.includes(preset)) field.value = preset;
  }
  // Only an explicit, valid choice of grade can produce a vehicle result.
  function refresh(from: number, preset?: FactoryOption, y?: string) {
    manual.value = "";
    el<HTMLDetailsElement>("custom").open = false;
    if (from < 0) fill(0, cars.map(c => c.make), preset?.make);
    const models = cars.filter(c => c.make === make.value);
    if (from < 1) fill(1, models.map(c => c.model), preset?.model);
    if (from < 2) fill(2, models.filter(c => c.model === model.value).flatMap(c => c.years).sort((a,b) => b-a).map(String), y);
    const list = candidates();
    if (from < 3) fill(3, list.map(c => c.id), preset?.id, list.map(c => c.trim));
    render();
  }
  fields.forEach((f, index) => f.onchange = () => refresh(index));
  buttons.forEach(b => b.onclick = () => {
    refresh(-1, cars.find(c => c.id === b.dataset.example), b.dataset.year);
    result.scrollIntoView({block: "nearest"});
  });
  el("reset").onclick = () => { refresh(-1); make.focus(); };
  manual.oninput = updateContact;
  el<HTMLDetailsElement>("custom").ontoggle = () => {
    if (!el<HTMLDetailsElement>("custom").open) { manual.value = ""; updateContact(); }
  };
  const query = readCatalogueUrl(location.href).searchParams;
  const y = query.get("year") || "";
  const preset = cars.find(c => c.id === query.get("vehicle") && c.years.some(year => String(year) === y));
  refresh(-1, preset, y);
}
