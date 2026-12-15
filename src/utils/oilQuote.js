// Escape catalogue labels before use in HTML; customer text is inserted as textContent or form values.
const root = document.querySelector("[data-oil-app]");
const $ = (id) => root.querySelector("#" + id);
const ar = root.lang === "ar";
const items = JSON.parse(root.dataset.oils);
const prices = new Map(items.map((item) => [item.slug, item.priceAED]));
const escapeHtml = (value) => String(value).replace(/[&<>"']/g,
  (char) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char],
);
const money = (amount) => (ar ? amount + " درهم" : "AED " + amount);
function oilSubtotal(selection) {
  const unit = prices.get(selection.oil);
  const qty = Number(selection.qty);
  return (
    t("Oil only", "الزيت فقط") +
    " · " +
    (qty > 1 ? qty + " × " + money(unit) + " = " : "") +
    money(Math.round(unit * 100) * qty / 100)
  );
}
function showTotal(id, selection) {
  const el = $(id);
  el.hidden = selection.mode !== "oil" || !prices.has(selection.oil);
  el.textContent = el.hidden ? "" : oilSubtotal(selection);
}
const pics = Object.fromEntries(items.map((item) => [item.slug, item.image]));
const byId = new Map(items.map((item) => [item.slug, item]));
const groupKey = (item) => item.family + "-" + item.litres;
const families = [...new Set(items.map(groupKey))].map((key) => ({
  key,
  variants: items
    .filter((o) => groupKey(o) === key)
    .map((o) => [o.grade, o.slug]),
}));
const sizeText = (litres) =>
  ar ? (litres === 1 ? "١ لتر" : "٤ لترات") : litres + " L";
const icons = {
  eye: '<path d="M2 12c5-10 15-10 20 0-5 10-15 10-20 0Z"/><circle cx="12" cy="12" r="3"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  car: '<path d="M3 18v-6l2-2 2-5h10l2 5 2 2v6H3ZM5 10h14M7 14H6m12 0h-1M5 18v2m14-2v2M2 9h2m16 0h2"/>',
  drop: '<path d="M12 2c0 0-7.4 8-7.4 12.4a7.4 7.4 0 0 0 14.8 0C19.4 10 12 2 12 2Z"/><path d="M9 14a3 3 0 0 0 2 3"/>',
  globe:
    '<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c-6 6-6 13 0 19 6-6 6-13 0-19Z"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  sliders:
    '<path d="M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.4"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  bars: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  quote:
    '<path d="M7 4h10a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-7l-6 3v-5a4 4 0 0 1-1-3V8a4 4 0 0 1 4-4Z"/><path d="M8 10h8m-8 4h5"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M16 5a2 2 0 0 0-2-2H6a3 3 0 0 0-3 3v8a2 2 0 0 0 2 2"/>',
  shop: '<path d="M3 10V8l2-5h14l2 5v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Zm2 3v8h14v-8m-9 8v-5h4v5"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"/>',
  wa: '<path d="M4.1 17.7A9.5 9.5 0 1 1 8 21l-6 1.4Z"/><path fill="currentColor" stroke="none" d="M8 6.7c.4-.3 1.1-.3 1.4.2l1.3 2.7c.2.6-.6 1.3-1 1.8a8 8 0 0 0 3.9 3.5c.6-.7 1-1.7 1.7-1.5l2.8 1.3c.5.4.1 1.5-.3 2-1 1.3-2.7 1.6-5.8 0C9.8 15.6 4 10 8 6.7Z"/>',
};
const icon = (k) =>
  '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' +
  icons[k] +
  "</svg>";
const t = (en, a) => (ar ? a : en);

const vehicles = {
  Nissan: [
    "Patrol",
    "Patrol Safari",
    "Sunny",
    "Altima",
    "X-Trail",
    "Kicks",
    "Pathfinder",
    "X-Terra",
    "Sentra",
    "Urvan",
    "Navara",
  ],
  Toyota: [
    "Land Cruiser",
    "Land Cruiser Prado",
    "Camry",
    "Corolla",
    "RAV4",
    "Hilux",
    "Fortuner",
    "Yaris",
    "FJ Cruiser",
    "Highlander",
    "Hiace",
    "Supra",
  ],
  Lexus: ["LX", "GX", "RX", "IS", "ES", "LS", "NX", "UX", "GS"],
  "Mercedes-Benz": [
    "C-Class",
    "E-Class",
    "S-Class",
    "G-Class",
    "GLC",
    "GLE",
    "GLS",
    "A-Class",
    "CLA",
    "V-Class",
  ],
  BMW: [
    "3 Series",
    "5 Series",
    "7 Series",
    "X1",
    "X3",
    "X5",
    "X6",
    "X7",
    "M3",
    "M4",
    "M5",
  ],
  Audi: ["A3", "A4", "A5", "A6", "A7", "A8", "Q3", "Q5", "Q7", "Q8"],
  Porsche: ["Cayenne", "Macan", "Panamera", "911", "718"],
  "Land Rover": [
    "Defender",
    "Range Rover",
    "Range Rover Sport",
    "Range Rover Velar",
    "Range Rover Evoque",
    "Discovery",
  ],
  Ford: [
    "F-150",
    "Explorer",
    "Everest",
    "Expedition",
    "Mustang",
    "Bronco",
    "Ranger",
  ],
  Honda: ["Accord", "Civic", "City", "CR-V", "Pilot", "HR-V"],
  Hyundai: [
    "Elantra",
    "Sonata",
    "Accent",
    "Tucson",
    "Santa Fe",
    "Creta",
    "Palisade",
  ],
  Kia: ["Sportage", "Seltos", "Picanto", "Sorento", "Carnival", "Cerato", "K5"],
  Chevrolet: ["Tahoe", "Silverado", "Suburban", "Camaro", "Malibu", "Captiva"],
  Jeep: ["Wrangler", "Grand Cherokee", "Gladiator", "Compass"],
  Mitsubishi: [
    "Pajero",
    "Montero Sport",
    "Lancer",
    "Outlander",
    "ASX",
    "Attrage",
  ],
  GMC: ["Sierra", "Yukon", "Acadia", "Terrain"],
  Mazda: ["CX-5", "CX-9", "Mazda3", "Mazda6"],
  Volkswagen: ["Golf", "Tiguan", "Touareg", "Teramont", "Passat"],
  Suzuki: ["Jimny", "Swift", "Vitara", "Baleno", "Dzire"],
  Infiniti: ["Q50", "QX50", "QX60", "QX80", "QX70"],
};
const lastYear = new Date().getFullYear() + 1;
const years = Array.from({ length: lastYear - 1989 }, (_, i) =>
  String(lastYear - i),
);
const state = {
  mode: "service",
  make: "",
  model: "",
  year: "",
  otherCar: "",
  engine: "",
  slot: "any",
  qty: "1",
  oil: "",
  filter: "",
  size: "",
  selected: families.map((f) => f.variants[0][1]),
};
let draft,
  summary = "";
const options = (arr, cur) =>
  arr
    .map((x) => {
      const [v, n] = Array.isArray(x) ? x : [x, x];
      return (
        '<option value="' +
        escapeHtml(v) +
        '"' +
        (cur === v ? " selected" : "") +
        ">" +
        escapeHtml(n) +
        "</option>"
      );
    })
    .join("");
function field(id, name, arr, val, disabled = false) {
  return (
    "<label><span>" +
    name +
    '</span><span class="select"><select id="' +
    id +
    '" ' +
    (disabled ? "disabled " : "") +
    (arr[0]?.[0] === "" ? "required" : "") +
    ">" +
    options(arr, val) +
    "</select>" +
    icon("down") +
    "</span></label>"
  );
}
function watch(id, obj, key, after) {
  $(id).onchange = (e) => {
    obj[key] = e.target.value;
    after?.();
  };
}
const oilLabel = (v) => {
  const item = byId.get(v[1]);
  return item.name + " · " + item.litres + " L";
};
function getOil(id) {
  for (const f of families) {
    const v = f.variants.find((v) => v[1] === id);
    if (v) return { v, f, label: oilLabel(v) };
  }
  return null;
}

const modeLabels = () => [
  ["service", t("Oil & filter change", "تغيير الزيت والفلتر"), "car"],
  ["oil", t("Oil only", "زيت فقط"), "drop"],
];
function modeHTML(mode) {
  return modeLabels()
    .map(
      ([key, label, ic]) =>
        '<button class="row mode" data-mode="' +
        key +
        '" aria-pressed="' +
        (key === mode) +
        '">' +
        icon(ic) +
        label +
        "</button>",
    )
    .join("");
}
function vehicleFields(pre, o) {
  const other = ["other", t("Other", "أخرى")];
  return (
    field(
      pre + "Make",
      t("Make", "الشركة"),
      [["", t("Select", "اختر الشركة")], ...Object.keys(vehicles), other],
      o.make,
    ) +
    field(
      pre + "Model",
      t("Model", "الموديل"),
      [["", t("Select", "اختر الموديل")], ...(vehicles[o.make] || []), other],
      o.model,
      !o.make || o.make === "other",
    ) +
    field(
      pre + "Year",
      t("Year", "سنة الصنع"),
      [
        ["", t("Select", "اختر السنة")],
        ...years,
        ["older", t("Earlier", "أقدم")],
      ],
      o.year,
    )
  );
}
function bindCars(pre, o, clear) {
  watch(pre + "Make", o, "make", () => {
    o.model = o.make === "other" ? "other" : "";
    o.otherCar = "";
    o.engine = "";
    const model = $(pre + "Model");
    model.innerHTML = options(
      [
        ["", t("Select", "اختر الموديل")],
        ...(vehicles[o.make] || []),
        ["other", t("Other", "أخرى")],
      ],
      o.model,
    );
    model.disabled = !o.make || o.make === "other";
    clear();
  });
  watch(pre + "Model", o, "model", () => {
    o.otherCar = "";
    o.engine = "";
    clear();
  });
  watch(pre + "Year", o, "year", clear);
}
function oilChoices(selectPrompt = true) {
  return [
    [
      "",
      selectPrompt
        ? t("Choose an oil", "اختر الزيت")
        : t("Ask the workshop", "اختيار الورشة"),
    ],
    ...families.flatMap((f) => f.variants.map((v) => [v[1], oilLabel(v)])),
  ];
}
function carError(obj, pre, target) {
  for (const key of ["Make", "Model", "Year"]) {
    if (!obj[key.toLowerCase()]) {
      $(target).textContent = t(
        "Select a make, model and year to continue.",
        "اختر الشركة والموديل وسنة الصنع للمتابعة.",
      );
      $(pre + key).focus();
      return true;
    }
  }
  return false;
}
function renderFinder() {
  const service = state.mode === "service";
  const oilCopy = {
    areaName: t("Dubai only · Al Quoz 1", "دبي فقط · القوز ١"),
    first: t("Castrol", "كاسترول"),
    second: t("Engine oils", "زيوت المحرك"),
    heroText: t(
      "Choose your oil and quantity to see the total. Check availability for collection in Al Quoz 1, Dubai.",
      "اختر الزيت والكمية لعرض المجموع، ثم تحقق من التوفّر للاستلام من القوز ١ بدبي.",
    ),
  };
  for (const [key, txt] of Object.entries(oilCopy)) {
    const el = $(key);
    el.dataset.original ??= el.textContent;
    el.textContent = service ? el.dataset.original : txt;
  }

  let note = service
    ? t("Service at Al Quoz 1, Dubai", "الخدمة في القوز ١، دبي")
    : t("Collection in Al Quoz 1, Dubai only", "الاستلام من القوز ١، دبي فقط");
  $("mainModes").innerHTML =
    modeHTML(state.mode) +
    '<div class="note row">' +
    icon(service ? "pin" : "shop") +
    note +
    "</div>";
  $("subnote").innerHTML = icon(service ? "pin" : "shop") + note;
  $("err").textContent = "";
  root.querySelectorAll("#mainModes button").forEach(
    (b) =>
      (b.onclick = () => {
        if (b.dataset.mode !== state.mode) {
          state.mode = b.dataset.mode;
          renderFinder();
          renderCards();
          root
            .querySelector("#mainModes [aria-pressed=true]")
            .focus({ preventScroll: true });
        }
      }),
  );
  const controls = service
    ? vehicleFields("main", state)
    : field("mainOil", t("Engine oil", "زيت المحرك"), oilChoices(), state.oil) +
      field(
        "mainQty",
        t("Bottles", "عدد العبوات"),
        packOptions(state.oil),
        state.qty,
      ) +
      pickup();
  $("mainFields").classList.toggle("oilOnly", !service);
  $("mainFields").innerHTML =
    controls +
    '<button id="review" class="button primary">' +
    icon(service ? "quote" : "shop") +
    t(
      service ? "Get a quote" : "Check stock",
      service ? "اطلب عرض سعر" : "تحقق من التوفّر",
    ) +
    "</button>";
  if (service)
    bindCars("main", state, () => {
      $("err").textContent = "";
    });
  else {
    watch("mainOil", state, "oil", () => {
      $("err").textContent = "";
      if (state.oil)
        state.selected[families.indexOf(getOil(state.oil).f)] = state.oil;
      state.filter = "";
      state.size = "";
      $("grade").value = "";
      renderCards();
    });
    watch("mainQty", state, "qty", () => showTotal("mainTotal", state));
  }
  $("review").onclick = () => {
    if (service && carError(state, "main", "err")) return;
    if (!service && !state.oil) {
      $("err").textContent = t(
        "Select an oil to ask the Dubai team.",
        "اختر الزيت للاستفسار من فرع دبي.",
      );
      $("mainOil").focus();
      return;
    }
    start(service ? "" : state.oil);
  };
}
function pickup() {
  return (
    '<div class="field"><span>' +
    t("Collection", "الاستلام") +
    '</span><span class="pickup row">' +
    icon("pin") +
    t("Al Quoz 1, Dubai", "القوز ١، دبي") +
    "</span></div>"
  );
}
function packOptions(id) {
  const litres = byId.get(id)?.litres;
  return Array.from({ length: 12 }, (_, i) => [
    String(i + 1),
    String(i + 1) + (litres ? " × " + sizeText(litres) : ""),
  ]);
}
function matchesFilters(item) {
  return (
    (!state.filter || state.filter === item.grade) &&
    (!state.size || state.size === String(item.litres))
  );
}
function renderCards() {
  if (state.oil && !matchesFilters(byId.get(state.oil))) {
    state.oil = "";
    if ($("mainOil")) $("mainOil").value = "";
  }
  if ($("mainQty"))
    $("mainQty").innerHTML = options(packOptions(state.oil), state.qty);
  root.querySelectorAll("[data-size]").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.size === state.size),
    );
  });
  $("no-packs").hidden = items.some(matchesFilters);
  showTotal("mainTotal", state);
  root.querySelectorAll(".oilcard").forEach((art, index) => {
    const f = families[index];
    const variants = f.variants.filter((v) => matchesFilters(byId.get(v[1])));
    art.hidden = !variants.length;
    if (art.hidden) return;
    const active =
      variants.find((v) => v[1] === state.selected[index]) || variants[0];
    const photo = art.querySelector(".bottle");
    photo.src = pics[active[1]];
    photo.alt = oilLabel(active);
    art.querySelector("[data-pack-price]").textContent = money(
      prices.get(active[1]),
    );
    art.querySelector("[data-action-label]").textContent =
      state.mode === "oil"
        ? t("Check stock", "تحقق من التوفّر")
        : t("Oil & filter quote", "عرض تغيير الزيت والفلتر");
    for (const link of art.querySelectorAll("[data-product]")) {
      link.href = root.dataset.base + active[1] + "/";
      link.setAttribute(
        "aria-label",
        t("View specifications for ", "عرض مواصفات ") + photo.alt,
      );
    }
    const item = byId.get(active[1]);
    art.querySelector("[data-variant]").textContent = item.name.replace(
      "Castrol " + item.family + " ",
      "",
    );
    art.querySelectorAll(".grade").forEach((b) => {
      b.hidden = !!state.filter && b.dataset.grade !== state.filter;
      const current = b.dataset.id === active[1];
      b.classList.toggle("active", current);
      b.setAttribute("aria-pressed", String(current));
      b.onclick = () => {
        state.selected[index] = b.dataset.id;
        if (state.mode === "oil") {
          state.oil = b.dataset.id;
          $("mainOil").value = state.oil;
          $("err").textContent = "";
        }
        renderCards();
      };
    });
    art.querySelector(".oilAction").onclick = () => start(active[1]);
  });
}
function start(oil) {
  draft = { ...state, oil };
  edit();
  $("drawer").showModal();
  $("drawer").scrollTop = 0;
}
function edit() {
  const d = draft,
    service = d.mode === "service",
    oil = getOil(d.oil);
  $("drawerTitle").textContent = service
    ? t("Request a service quote", "طلب عرض سعر للخدمة")
    : t("Check stock", "تحقق من التوفّر");
  const selected = oil
    ? '<img src="' +
      escapeHtml(pics[d.oil]) +
      '" alt=""><div><h3 dir="ltr">' +
      escapeHtml(oil.label) +
      '</h3><p class="sub small">' +
      (service
        ? t(
            "Oil preference · Service quoted separately",
            "الزيت المفضّل · يُحدّد سعر الخدمة بشكل منفصل",
          )
        : money(prices.get(d.oil)) +
          t(
            " per " + sizeText(byId.get(d.oil).litres) + " bottle",
            " للعبوة سعة " + sizeText(byId.get(d.oil).litres),
          )) +
      "</p></div>"
    : !service
      ? icon("drop") +
        "<div><h3>" +
        t("Oil for collection", "استلام الزيت من الفرع") +
        '</h3><p class="sub small">' +
        t("Al Quoz 1, Dubai", "القوز ١، دبي") +
        "</p></div>"
      : icon("car") +
        "<div><h3>" +
        t("Oil & filter change", "تغيير الزيت والفلتر") +
        '</h3><p class="sub small">' +
        t("Al Quoz 1 · Dubai workshop", "ورشة القوز ١، دبي") +
        "</p></div>";
  const serviceInputs =
    '<div class="pair">' +
    vehicleFields("d", d) +
    field(
      "dSlot",
      t("Preferred visit", "الوقت المفضّل"),
      slotOptions(),
      d.slot,
    ) +
    '</div><label id="customCar"><span>' +
    t("Your vehicle", "سيارتك") +
    '</span><input id="carText" maxlength="70" autocomplete="off" placeholder="' +
    t("Make and model", "الشركة والموديل") +
    '"></label><label><span>' +
    t("Engine (optional)", "المحرك (اختياري)") +
    '</span><input id="engine" maxlength="50" autocomplete="off" dir="auto" placeholder="' +
    t("e.g. 3.5 L V6", "مثلاً ٣٫٥ لتر V6") +
    '"></label>';
  const oilInputs =
    '<div class="pair">' +
    pickup() +
    field("dQty", t("Bottles", "عدد العبوات"), packOptions(d.oil), d.qty) +
    "</div>";
  $("body").innerHTML =
    '<div class="chosen row">' +
    selected +
    '</div><div class="modebar" id="sheetModes">' +
    modeHTML(d.mode) +
    '</div><div class="stacked">' +
    (service ? serviceInputs : "") +
    field(
      "dOil",
      service
        ? t("Oil preference", "الزيت المفضّل")
        : t("Engine oil", "زيت المحرك"),
      oilChoices(!service),
      d.oil,
    ) +
    (service
      ? ""
      : oilInputs +
        '<div id="drawerTotal" class="oilTotal" aria-live="polite"></div>') +
    "</div>" +
    '<p class="detailnote">' +
    (service
      ? t(
          "The Dubai workshop checks the oil specification, quantity and filter before confirming the price and appointment.",
          "تتأكد ورشة دبي من مواصفات الزيت والكمية والفلتر قبل تأكيد السعر والموعد.",
        )
      : t(
          "Filter and labour are extra. Please confirm stock before collecting in Dubai.",
          "الفلتر وأجرة التغيير منفصلان. تأكد من التوفّر قبل الاستلام من فرع دبي.",
        )) +
    '</p><div class="sheetfooter"><p id="sheetError" role="alert" style="color:#ffd98b"></p><button class="button primary whole" id="buildMsg">' +
    icon("wa") +
    t("Review request", "مراجعة الطلب") +
    "</button><p>" +
    t(
      "You can edit the message before opening WhatsApp.",
      "يمكنك تعديل الرسالة قبل فتح واتساب.",
    ) +
    "</p></div>";
  root.querySelectorAll("#sheetModes button").forEach(
    (b) =>
      (b.onclick = () => {
        if (b.dataset.mode !== d.mode) {
          d.mode = b.dataset.mode;
          edit();
        }
      }),
  );
  watch("dOil", d, "oil", () => {
    const y = $("drawer").scrollTop;
    edit();
    $("drawer").scrollTop = y;
    $("dOil").focus({ preventScroll: true });
  });
  if (service) {
    function custom() {
      $("sheetError").textContent = "";
      $("customCar").hidden = d.model !== "other";
      $("carText").value = d.otherCar;
      $("engine").value = d.engine;
    }
    bindCars("d", d, custom);
    custom();
    $("carText").oninput = (e) => {
      d.otherCar = e.target.value;
    };
    $("engine").oninput = (e) => {
      d.engine = e.target.value;
    };
    watch("dSlot", d, "slot");
  } else {
    showTotal("drawerTotal", d);
    watch("dQty", d, "qty", () => showTotal("drawerTotal", d));
  }
  $("buildMsg").onclick = () => {
    if (service && carError(d, "d", "sheetError")) return;
    if (service && d.model === "other" && !d.otherCar.trim()) {
      $("sheetError").textContent = t(
        "Enter your vehicle details.",
        "أدخل بيانات سيارتك.",
      );
      $("carText").focus();
      return;
    }
    if (!service && !d.oil) {
      $("sheetError").textContent = t(
        "Select an oil first.",
        "اختر نوع الزيت أولاً.",
      );
      $("dOil").focus();
      return;
    }
    message();
  };
}
function slotOptions() {
  return [
    ["any", t("Flexible", "أي وقت")],
    ["am", t("Morning", "صباحاً")],
    ["pm", t("Afternoon", "بعد الظهر")],
    ["eve", t("Evening", "مساءً")],
  ];
}
function message() {
  const d = draft,
    service = d.mode === "service",
    oil = getOil(d.oil);
  const place = t("Al Quoz 1, Dubai", "القوز ١، دبي");
  const vehicle = [
    d.make === "other" ? "" : d.make,
    d.model === "other" ? d.otherCar.trim() : d.model,
    d.year === "older" ? t("Pre-1990", "قبل 1990") : d.year,
    d.engine.trim(),
  ]
    .filter(Boolean)
    .join(" ");
  const lines = [
    t("Hello Khalid Amin Tyres,", "السلام عليكم خالد أمين تايرز،"),
  ];
  if (service) {
    lines.push(
      t(
        "I’d like an oil and filter change at your Al Quoz workshop for my ",
        "أرغب بتغيير الزيت والفلتر في ورشة القوز لسيارتي ",
      ) +
        vehicle +
        ".",
    );
    if (oil)
      lines.push(
        t("My preference is ", "أفضّل استخدام ") +
          oil.label +
          t(
            " if it meets the engine specification.",
            " إذا كان مطابقاً لمواصفات المحرك.",
          ),
      );
    if (d.slot !== "any")
      lines.push(
        t("Preferred time — ", "الوقت المفضّل — ") +
          slotOptions().find((v) => v[0] === d.slot)[1] +
          ".",
      );
    lines.push(
      t(
        "Please confirm the correct oil, quantity, total price including the filter and labour, and the next available appointment.",
        "يرجى تأكيد نوع الزيت المناسب والكمية والسعر الإجمالي شاملاً الفلتر وأجرة التغيير وأقرب موعد متاح.",
      ),
    );
  } else {
    lines.push(
      t(
        "I’d like to collect the following oil from your Dubai branch in Al Quoz 1.",
        "أرغب باستلام الزيت التالي من فرع دبي في القوز ١.",
      ),
    );
    lines.push(d.qty + " × " + oil.label);
    lines.push(oilSubtotal(d));
    lines.push(
      t(
        "Please confirm the specification and availability for collection.",
        "يرجى تأكيد المواصفات والتوفّر للاستلام.",
      ),
    );
  }
  summary = lines.join("\n\n");
  $("drawerTitle").textContent = t("Your request", "مراجعة الطلب");
  $("body").innerHTML =
    '<div class="row via">' +
    icon("wa") +
    "WhatsApp · " +
    place +
    '</div><div class="message" id="final"></div><div class="callout">' +
    t(
      "Send the message in WhatsApp and wait for the Dubai team to confirm.",
      "أرسل الرسالة عبر واتساب وانتظر تأكيد فريق دبي.",
    ) +
    '</div><div class="sheetfooter"><a id="send" target="_blank" rel="noopener noreferrer" class="button primary whole">' +
    icon("wa") +
    t("Open WhatsApp · Dubai", "فتح واتساب دبي") +
    '</a><button id="copy" class="button secondary whole">' +
    icon("copy") +
    t("Copy message", "نسخ الرسالة") +
    '</button><button id="edit" class="button secondary whole">' +
    t("Edit request", "تعديل الطلب") +
    '</button><p role="status" id="copyStatus"></p></div>';
  $("final").textContent = summary;
  $("send").href =
    "https://wa.me/" +
    root.dataset.number +
    "?text=" +
    encodeURIComponent(summary);
  $("copy").onclick = async () => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(summary);
      copied = true;
    } catch {
      const range = document.createRange();
      range.selectNodeContents($("final"));
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      try {
        copied = document.execCommand("copy");
      } catch {}
      if (copied) sel.removeAllRanges();
    }
    if ($("copyStatus"))
      $("copyStatus").textContent = copied
        ? t("Message copied.", "تم نسخ الرسالة.")
        : t(
            "Text selected. Use your device’s Copy command.",
            "تم تحديد النص. اختر نسخ من جهازك.",
          );
  };
  $("edit").onclick = () => {
    edit();
    $("drawer").scrollTop = 0;
    $("close").focus();
  };
  $("drawer").scrollTop = 0;
  $("close").focus();
}
$("close").onclick = () => $("drawer").close();
$("drawer").addEventListener("click", (e) => {
  if (e.target === $("drawer")) {
    const r = e.target.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right) $("drawer").close();
  }
});
$("drawer").addEventListener("close", () => {
  draft = null;
  summary = "";
  $("body").replaceChildren();
});

if (root.dataset.selected) {
  root.querySelectorAll("[data-request]").forEach(
    (btn) =>
      (btn.onclick = () => {
        state.mode = btn.dataset.request;
        start(root.dataset.selected);
      }),
  );
} else {
  root.querySelector("[data-pack-controls]").hidden = false;
  root.querySelectorAll("[data-size]").forEach((button) => {
    button.onclick = () => {
      state.size = button.dataset.size;
      renderCards();
    };
  });
  watch("grade", state, "filter", renderCards);
  renderFinder();
  renderCards();
}
