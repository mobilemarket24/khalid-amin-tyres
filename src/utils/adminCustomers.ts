type DirectoryQuery = { p_query: string; p_branch: string; p_offers: string; p_page: number };
type Customer = {
  name: string; phone: string; joined: string; opted_in: boolean;
  orders: number; dubai: number; sharjah: number; paid: number; paid_aed: number;
  latest: null | {
    ref: string; branch: string; status: string; date: string;
    product: string; units: number; total: number;
  };
};
type Directory = { rows: Customer[]; total: number; opted_in: number; paid: number; paid_aed: number };
type Lookup = (args: DirectoryQuery, signal: AbortSignal) => Promise<{ data?: Directory; denied?: boolean }>;

const date = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dubai", day: "numeric", month: "short", year: "numeric",
});
const money = new Intl.NumberFormat("en-AE", { style: "currency", currency: "AED" });
const orderLabel = (n: number) => n === 1 ? "1 order" : n + " orders";

function customerCard(template: HTMLTemplateElement, row: Customer) {
  const card = template.content.cloneNode(true) as DocumentFragment;
  function set(field: string, value: string) {
    const el = card.querySelector<HTMLElement>("[data-" + field + "]")!;
    el.textContent = value;
    return el;
  }
  set("name", row.name);
  set("phone", "+" + row.phone);
  set("joined", "Joined " + date.format(new Date(row.joined)));
  set("consent", row.opted_in ? "Opted in" : "No consent")
    .classList.add(row.opted_in ? "text-emerald-300" : "text-slate-300");
  set("orders", orderLabel(row.orders));
  const places = [];
  if (row.sharjah) places.push("Sharjah · " + row.sharjah);
  if (row.dubai) places.push("Dubai · " + row.dubai);
  set("branches", places.join("  /  "));
  set("amount", money.format(row.paid_aed));
  set("payments", orderLabel(row.paid) + " paid");
  const last = row.latest;
  if (last) {
    card.querySelector("details")!.hidden = false;
    set("ref", [last.ref, last.branch.toUpperCase(), date.format(new Date(last.date))].join(" · "));
    set("product", last.units + " × " + (last.product || "Item"));
    set("bill", last.status.toUpperCase() + " · " + money.format(last.total));
  }
  return card;
}

export function mountDirectory(root: HTMLElement, verify: () => Promise<string>, lookup: Lookup) {
  const get = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>("[data-" + name + "]")!;
  const form = get<HTMLFormElement>("filters");
  const search = get<HTMLInputElement>("search");
  const branch = get<HTMLSelectElement>("branch");
  const offers = get<HTMLSelectElement>("offers");
  const template = get<HTMLTemplateElement>("card");
  const prev = get<HTMLButtonElement>("prev");
  const next = get<HTMLButtonElement>("next");
  const refresh = get<HTMLButtonElement>("refresh");
  const status = get("status");
  const list = get("list");
  const stats = get("stats");
  const pages = get("pages");
  const life = new AbortController();
  const options = { signal: life.signal };
  let pending: AbortController | undefined;
  let page = 0;

  function clearRows() {
    list.replaceChildren();
    pages.hidden = stats.hidden = true;
    stats.querySelectorAll("[data-metric]").forEach(el => { el.textContent = ""; });
  }
  function deny() {
    form.hidden = refresh.hidden = true;
    search.value = "";
    status.textContent = "Only an active owner with order review access can view customers.";
  }
  async function load(target = 0) {
    if (life.signal.aborted) return;
    pending?.abort();
    pending = new AbortController();
    const { signal } = pending;
    clearRows();
    status.textContent = "Loading customers…";
    refresh.hidden = true;
    try {
      const role = await verify();
      if (signal.aborted) return;
      if (role === "unavailable") throw new Error();
      if (role !== "admin") return deny();
      const { data, denied } = await lookup({
        p_query: search.value.trim(), p_branch: branch.value, p_offers: offers.value, p_page: target,
      }, signal);
      if (signal.aborted) return;
      if (denied) return deny();
      if (!data || !Array.isArray(data.rows)) throw new Error();
      if (target > 0 && !data.rows.length) return void load();
      const cards = data.rows.map(row => customerCard(template, row));
      page = target;
      form.hidden = refresh.hidden = stats.hidden = false;
      get('metric="count"').textContent = String(data.total);
      get('metric="consent"').textContent = String(data.opted_in);
      get('metric="paid"').textContent = String(data.paid);
      get('metric="revenue"').textContent = money.format(data.paid_aed);
      list.replaceChildren(...cards);
      const start = page * 25;
      const end = start + cards.length;
      status.textContent = data.total
        ? (start + 1) + "–" + end + " of " + data.total + " · Newest first"
        : (search.value.trim() || branch.value !== "all" || offers.value !== "all")
          ? "No matching customers. Clear the filters to see all accounts."
          : "No registered customers yet.";
      prev.disabled = page === 0;
      next.disabled = end >= data.total;
      pages.hidden = prev.disabled && next.disabled;
    } catch {
      if (signal.aborted) return;
      clearRows();
      status.textContent = "Could not load customers. Refresh to try again.";
      refresh.hidden = false;
    }
  }

  form.addEventListener("submit", e => { e.preventDefault(); void load(); }, options);
  form.addEventListener("reset", () => queueMicrotask(() => load()), options);
  branch.addEventListener("change", () => load(), options);
  offers.addEventListener("change", () => load(), options);
  search.addEventListener("input", () => {
    pending?.abort();
    clearRows();
    if (!search.value.trim()) void load();
    else status.textContent = "Press Search to see matching accounts.";
  }, options);
  refresh.addEventListener("click", () => load(page), options);
  function turn(delta: number) {
    void load(page + delta);
    root.scrollIntoView({ block: "start" });
  }
  prev.addEventListener("click", () => turn(-1), options);
  next.addEventListener("click", () => turn(1), options);
  void load();
  return () => {
    life.abort();
    pending?.abort();
    clearRows();
    form.hidden = refresh.hidden = true;
    search.value = status.textContent = "";
  };
}
