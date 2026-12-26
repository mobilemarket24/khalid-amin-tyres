import { createView, sections } from "./view.mjs";
import { getWhatsAppUrl } from "../../../utils/whatsapp";
const root = document.querySelector("#kat-prices");
const {
  state: s,
  services,
  has,
  bundle,
  add,
  remove,
  sync,
  T,
  render,
  review,
  request,
  estimate,
} = createView(document.documentElement.lang === "ar");
const $ = (q) => root.querySelector(q);
const app = $("#price-app"),
  modal = $("#price-review"),
  notify = $("#price-notice");
const header = document.querySelector("body > header");
function setOffset() {
  root.style.setProperty("--header", (header?.offsetHeight || 0) + "px");
}
if (header) new ResizeObserver(setOffset).observe(header);
setOffset();
function showMessage() {
  $("#price-message").textContent = request();
  $("[data-price-wa]").href = getWhatsAppUrl("dubai", request());
  $("#price-feedback").textContent = "";
}
// Carry only validated options when a visitor explicitly changes language. No free text is saved.
const key = "kat:service-selection:v1";
for (const link of document.querySelectorAll("[data-language-switch]"))
  link.addEventListener("click", () => {
    const { vehicle, size, manualSize, buy, zone, tyres, cart, tab } = s;
    link.hash = sections[tab];
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({
          vehicle,
          size,
          manualSize,
          buy,
          zone,
          tyres,
          cart,
          tab,
          ar: !s.ar,
          expires: Date.now() + 30000,
        }),
      );
    } catch {}
  });
try {
  const prev = JSON.parse(sessionStorage.getItem(key) || "null");
  sessionStorage.removeItem(key);
  if (
    prev?.ar === s.ar &&
    prev.expires > Date.now() &&
    sections[prev.tab] === location.hash.slice(1)
  ) {
    for (const [field, limit] of [
      ["vehicle", 2],
      ["size", 3],
      ["zone", 3],
      ["tyres", 4],
    ]) {
      if (
        Number.isInteger(prev[field]) &&
        prev[field] >= Number(field === "tyres") &&
        prev[field] <= limit
      )
        s[field] = prev[field];
    }
    s.manualSize = prev.manualSize === true;
    s.buy = prev.buy === true;
    const choices = services();
    if (s.buy) add("ours");
    if (Array.isArray(prev.cart))
      for (const entry of prev.cart.slice(0, choices.length)) {
        const row = choices.find((x) => x.id === entry?.id);
        if (!row || row.tab === 1 || row.id === "combo") continue;
        add(row.id);
        if (row.qty && [1, 2, 3, 4].includes(entry.q)) has(row.id).q = entry.q;
      }
  }
} catch {}
function openTab() {
  const index = sections.indexOf(location.hash.slice(1));
  if (index < 0) return;
  s.tab = index;
  draw();
  requestAnimationFrame(() =>
    app.scrollIntoView({ block: "start", behavior: "instant" }),
  );
}
window.addEventListener("hashchange", openTab);
let timer;
function say(txt) {
  clearTimeout(timer);
  notify.textContent = txt;
  notify.classList.add("show");
  timer = setTimeout(() => notify.classList.remove("show"), 3000);
}
function draw(focus = "", align = false) {
  const nav = $(".nav"),
    last = nav?.scrollLeft || 0;
  const old = focus && $(focus),
    y = old && old.getBoundingClientRect().top;
  app.innerHTML = render();
  $(".nav").scrollLeft = last;
  const active = $('[data-tab="' + s.tab + '"]'),
    box = $(".nav").getBoundingClientRect(),
    b = active.getBoundingClientRect();
  if (b.left < box.left || b.right > box.right)
    $(".nav").scrollLeft += b.left - box.left - (box.width - b.width) / 2;
  if (focus && $(focus)) {
    $(focus).focus({ preventScroll: true });
    if (align && old)
      window.scrollBy(0, $(focus).getBoundingClientRect().top - y);
  }
}
function clear() {
  s.cart = [];
  s.buy = false;
  draw();
  say(T("Workshop selection cleared", "تم مسح اختيارات الفرع"));
}
function hint() {
  if (bundle()) say(T("Package price applied", "تم تطبيق سعر الباقة"));
}
function remember(source) {
  if (source.hasAttribute("data-text")) {
    s[source.dataset.text] = source.value;
    if (modal.open) {
      showMessage();
    }
  }
}
root.addEventListener("input", (e) => remember(e.target));
root.addEventListener("change", (e) => {
  const el = e.target,
    key = el.dataset.key;
  if (key) {
    const was = bundle();
    s[key] = Number(el.value);
    if (key === "size") s.manualSize = true;
    if (key === "vehicle" && s.tab === 0 && !s.manualSize && s.vehicle !== 2) {
      s.size = s.vehicle;
      say(T("Check the selected wheel size.", "تأكد من مقاس الجنط المختار."));
    }
    sync();
    draw("#price-" + key);
    if (s.tab !== 1) {
      if (was && !bundle())
        say(
          T(
            "Package no longer applies. Services priced separately.",
            "الباقة ما تشمل هالاختيار. يتم تسعير كل خدمة على حدة.",
          ),
        );
      else hint();
    }
  }
  if (el.id === "price-buy") {
    s.buy = el.checked;
    sync();
    if (s.buy) add("ours");
    draw("#price-buy");
    say(
      T(
        s.buy
          ? "Workshop fitting & balancing included. Tyres quoted separately."
          : "Prices for your own tyres restored.",
        s.buy
          ? "التركيب والترصيص في الفرع مشمولان. سعر الإطارات منفصل."
          : "رجعت أسعار تركيب إطارات من عندك.",
      ),
    );
  }
});
root.addEventListener("click", async (e) => {
  const el = e.target.closest("button,a");
  if (!el || el.disabled || e.ctrlKey || e.metaKey) return;
  const { act, tab, step, toggle, remove: id } = el.dataset;
  if (tab !== undefined) {
    const past = app.getBoundingClientRect().top;
    s.tab = Number(tab);
    notify.textContent = "";
    notify.classList.remove("show");
    draw('[data-tab="' + tab + '"]');
    history.replaceState(history.state, "", "#" + sections[s.tab]);
    if (past <= (header?.offsetHeight || 0) + 1)
      app.scrollIntoView({ block: "start", behavior: "instant" });
    return;
  }
  if (step) {
    const obj = step === "tyres" ? s : has(step),
      key = obj === s ? "tyres" : "q";
    if (obj) {
      obj[key] = Math.min(4, Math.max(1, obj[key] + Number(el.dataset.delta)));
      draw(
        '[data-step="' + step + '"][data-delta="' + el.dataset.delta + '"]',
        true,
      );
      if (obj !== s) hint();
    }
    return;
  }
  if (toggle) {
    const was = bundle(),
      len = s.cart.length;
    if (toggle === "combo" ? was : has(toggle)) {
      remove(toggle);
      if (toggle === "ours") s.buy = false;
    } else {
      add(toggle);
      if (!bundle() && s.cart.length <= len)
        say(
          T(
            "Replaced the overlapping service.",
            "تم استبدال الخدمة المتداخلة.",
          ),
        );
      hint();
    }
    draw('[data-toggle="' + toggle + '"]', true);
    return;
  }
  if (id) {
    remove(id);
    if (id === "ours") s.buy = false;
    draw();
    if (modal.open) {
      if (!s.cart.length) {
        modal.close();
        return;
      }
      modal.innerHTML = review();
      showMessage();
      modal.querySelector("details").open = true;
      modal.querySelector("summary").focus();
    }
    return;
  }
  if (act === "clear") clear();
  if (act === "focus") {
    const pick = $(".pick");
    if (pick) {
      pick.focus({ preventScroll: true });
      pick
        .closest("article")
        .scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }
  if (act === "review" && estimate().items.length) {
    modal.innerHTML = review();
    showMessage();
    modal.showModal();
    modal.scrollTop = 0;
  }
  if (act === "close") modal.close();
  if (act === "copy") {
    const msg = request();
    let copied = false;
    try {
      await navigator.clipboard.writeText(msg);
      copied = true;
    } catch {
      const r = document.createRange(),
        sel = getSelection();
      r.selectNodeContents($("#price-message"));
      sel.removeAllRanges();
      sel.addRange(r);
      try {
        copied = document.execCommand("copy");
      } catch {}
    }
    $("#price-feedback").textContent = copied
      ? T("Copied. Nothing was sent.", "تم النسخ من دون إرسال.")
      : T(
          "Select the request above to copy it manually.",
          "حدّد نص الطلب أعلاه وانسخه يدوياً.",
        );
  }
});
modal.addEventListener("close", () => {
  modal.innerHTML = "";
  const area = app.querySelector('[data-text="area"]');
  if (area) area.value = s.area;
});
modal.addEventListener("click", (e) => {
  if (e.target === modal) {
    const b = modal.getBoundingClientRect();
    if (
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    )
      modal.close();
  }
});

openTab();
