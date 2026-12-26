import { createMenu } from "./menu.mjs";
export const sections = ["wheels", "mobile", "oil", "battery", "repairs"];
export function createView(ar = false) {
  const menu = createMenu(ar);
  menu.state.vanNote = "";
  const {
    state: s,
    T,
    escapeHTML: esc,
    money,
    tabs,
    vehicles,
    sizes,
    zones,
    services,
    has,
    amount,
    bundle,
    summary,
    rates,
  } = menu;
  const paths = {
    pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    world:
      "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M2 12h20 M12 2c-5.4 4.5-5.4 15.5 0 20 5.4-4.5 5.4-15.5 0-20",
    receipt:
      "M5 3l2 1.5L9.5 3 12 4.5 14.5 3 17 4.5 19 3v18l-2-1.5-2.5 1.5-2.5-1.5L9.5 21 7 19.5 5 21z M9 9h6M9 13h6",
    wheel:
      "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M18.5 12a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0 M12 12V6m0 6 6-2m-6 2 3.6 5m-3.6-5-3.6 5m3.6-5-6-2",
    van: "M5 18H2V6h12v12H9m5-9h4l4 5v4h-1m-4 0h-3 M9 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M21 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M14 14h8",
    oil: "M12 2C10 6 5 10 5 15a7 7 0 1 0 14 0c0-5-5-9-7-13z M9 15c0 1.7 1.4 3 3 3",
    battery: "M2 7h20v13H2z M5 7V4h4v3m6 0V4h4v3 M5 13h4m-2-2v4m8-2h4",
    wrench:
      "M21 5.7l-4.2 4.2-3-3L18 2.7A6.6 6.6 0 0 0 9.3 11L2.7 17.6a2.6 2.6 0 0 0 3.7 3.7l6.6-6.6A6.6 6.6 0 0 0 21 5.7z",
    plus: "M5 12h14M12 5v14",
    minus: "M5 12h14",
    check: "M4 12l5 5 11-11",
    close: "M5 5l14 14M5 19 19 5",
    down: "M6 9l6 6 6-6",
    next: "M4 12h16m-7-7 7 7-7 7",
    tag: "M3 3h9l10 10-9 9L3 12z M8 8h.1",
    shield: "M12 2l8 3v6q0 7-8 11-8-4-8-11V5z M8.5 11.5l2.5 2.5 5-5",
    car: "M5 10l2-5h10l2 5 2 2v6H3v-6l2-2z M5 10h14M6 14h2m8 0h2M5 18v2m14-2v2",
    copy: "M8 8h13v13H8zM4 16H3V3h13v1",
    lock: "M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3M12 14v3",
    info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v5m0-9v.1",
  };
  const ic = (name, w = 20) =>
    '<svg class="ic ' +
    name +
    '" aria-hidden="true" width="' +
    w +
    '" height="' +
    w +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[name] +
    '"/></svg>';
  const vat = () =>
    T("5% VAT included", "الأسعار شاملة ضريبة القيمة المضافة 5٪");
  const loc = () => T("Al Quoz 1, Dubai", "القوز 1، دبي");
  const visit = () =>
    s.tab === 1
      ? T("Mobile visit", "زيارة متنقلة")
      : T("In the workshop", "داخل الفرع");
  const from = () => T("From ", "ابتداءً من ");
  const price = (a, q = 1) =>
    (a.price !== null && a.from ? from() : "") + money(amount(a, q));
  const label = (a) =>
    [a.lab ? T("Labour only", "أجرة العمل فقط") : "", a.unit]
      .filter(Boolean)
      .join(" · ");
  const choice = (id, caption, values, icon) =>
    '<label class="field">' +
    caption +
    '<span class="sel">' +
    (icon ? ic(icon) : "") +
    '<select id="price-' +
    id +
    '" data-key="' +
    id +
    '">' +
    values
      .map(
        (value, i) =>
          '<option value="' +
          i +
          '"' +
          (s[id] === i ? " selected" : "") +
          ">" +
          value +
          "</option>",
      )
      .join("") +
    "</select>" +
    ic("down", 16) +
    "</span></label>";
  const input = (id, txt, placeholder = "", len = 80) =>
    '<label class="field">' +
    txt +
    '<input data-text="' +
    id +
    '" type="text" maxlength="' +
    len +
    '" value="' +
    esc(s[id]) +
    '" placeholder="' +
    esc(placeholder) +
    '" autocomplete="off" dir="auto"></label>';
  function counter(id, n, caption) {
    const b = (way, icon, txt, disabled) =>
      '<button type="button" data-step="' +
      id +
      '" data-delta="' +
      way +
      '" aria-label="' +
      txt +
      " " +
      caption +
      '" ' +
      (disabled ? "disabled" : "") +
      ">" +
      ic(icon, 16) +
      "</button>";
    return (
      '<span class="counter" dir="ltr">' +
      b(-1, "minus", T("Decrease", "تقليل"), n <= 1) +
      "<b>" +
      n +
      "</b>" +
      b(1, "plus", T("Increase", "زيادة"), n >= 4) +
      "</span>"
    );
  }
  function controls() {
    const car = choice(
      "vehicle",
      T("Vehicle type", "فئة السيارة"),
      vehicles(),
      "car",
    );
    const wheel = choice(
      "size",
      T("Wheel size", "مقاس الجنط"),
      sizes(),
      "wheel",
    );
    const both = s.tab === 0 || s.tab === 1;
    return (
      '<div class="controls">' +
      car +
      (both ? wheel : "") +
      "</div>" +
      (s.tab === 0
        ? '<label class="buy"><input type="checkbox" id="price-buy" ' +
          (s.buy ? "checked" : "") +
          "><span>" +
          T(
            "I’m buying tyres from Khalid Amin",
            "بشتري الإطارات من خالد أمين",
          ) +
          "</span></label>"
        : "") +
      (s.tab === 1
        ? '<div class="controls vanform">' +
          choice("zone", T("Visit area", "منطقة الزيارة"), zones(), "pin") +
          '<label class="field">' +
          T("Number of tyres", "عدد الإطارات") +
          counter("tyres", s.tyres, T("tyres", "الإطارات")) +
          "</label></div>" +
          input(
            "area",
            T("Neighbourhood or landmark", "اسم الحي أو معلم قريب"),
            T(
              "e.g. Al Quoz 1, near Oasis Mall",
              "مثلاً القوز 1 قرب الواحة مول",
            ),
          ) +
          '<p class="hint">' +
          T(
            "The workshop confirms the zone and the full price before dispatch. One call-out covers 1–4 tyres.",
            "الفرع يؤكد المنطقة والتكلفة الكاملة قبل الإرسال. رسوم انتقال واحدة لزيارة تشمل من إطار واحد إلى أربعة إطارات.",
          ) +
          "</p>"
        : "")
    );
  }
  function service(a) {
    const special = a.id === "combo" || a.id === "ours";
    const checked = a.id === "combo" ? bundle() : !!has(a.id);
    const name = a.name;
    const badge = a.save
      ? '<span class="deal">' +
        ic("tag", 14) +
        T("Save ", "وفّر ") +
        money(a.save) +
        "</span>"
      : "";
    const q = a.qty ? has(a.id)?.q : 0;
    const btn =
      '<button type="button" data-toggle="' +
      a.id +
      '" class="pick" aria-label="' +
      T(checked ? "Remove " : "Add ", checked ? "إزالة " : "إضافة ") +
      name +
      '" aria-pressed="' +
      !!checked +
      '">' +
      ic(checked ? "check" : "plus", 21) +
      "</button>";
    const four =
      a.four != null
        ? '<small class="four">' +
          T("4 for ", "٤ بـ ") +
          money(a.four) +
          "</small>"
        : "";
    return (
      '<article class="item ' +
      (special ? "featured " : "") +
      (checked ? "chosen " : "") +
      '" id="row-' +
      a.id +
      '"><div class="detail"><div class="itemname"><h3>' +
      name +
      "</h3>" +
      badge +
      (bundle() && ["align", "balance"].includes(a.id)
        ? '<span class="deal">' + T("In package", "ضمن الباقة") + "</span>"
        : "") +
      "</div><p>" +
      a.info +
      '</p></div><div class="rate">' +
      (a.from && a.price != null ? "<small>" + from() + "</small>" : "") +
      "<b>" +
      money(a.price) +
      "</b><small>" +
      label(a) +
      "</small>" +
      four +
      "</div>" +
      btn +
      (q
        ? '<div class="number">' +
          T("Quantity", "العدد") +
          counter(a.id, q, name) +
          "<strong>" +
          price(a, q) +
          "</strong></div>"
        : "") +
      "</article>"
    );
  }
  function estimate() {
    if (s.tab !== 1) return summary();
    const a = services().find((a) => a.id === "van");
    return {
      items: [{ ...a, q: 1 }],
      n: a.price,
      partial: true,
      hasValue: a.price !== null,
      starts: a.from,
    };
  }
  const total = (e) =>
    !e.items.length
      ? "—"
      : !e.hasValue
        ? money(null)
        : (e.starts ? from() : "") +
          (e.n === 0 && e.partial ? money(null) : money(e.n));
  const sumLabel = (e) =>
    s.tab === 1
      ? T("Call-out only", "رسوم الانتقال فقط")
      : e.partial
        ? T("Subtotal only", "مجموع جزئي")
        : T("Estimated total", "المجموع التقديري");
  const context = () =>
    vehicles()[s.vehicle] +
    (s.tab < 2 ||
    s.cart.some((a) => services().find((b) => b.id === a.id)?.tab === 0)
      ? " · " + sizes()[s.size]
      : "");
  const disclaimer = (e) =>
    s.tab === 1
      ? T(
          "Fitting, tyres and balancing need a separate quote.",
          "التركيب والإطارات والترصيص تحتاج إلى تسعير منفصل.",
        )
      : e.partial
        ? T(
            "The final price needs confirmation. Parts, tyres and unpriced work are separate.",
            "السعر النهائي يحتاج تأكيد. القطع والإطارات وأي عمل غير مسعّر تُحسب بشكل منفصل.",
          )
        : e.starts
          ? T(
              "Starting prices may change after inspection.",
              "الأسعار المبدئية قد تتغيّر بعد الفحص.",
            )
          : T(
              "We confirm the price before starting any work.",
              "نؤكد لك التكلفة قبل ما نبدأ أي عمل.",
            );
  function line(a) {
    return (
      '<div class="line"><div>' +
      a.name +
      (a.qty ? " × " + a.q : "") +
      (a.lab
        ? "<small>" + T("Labour only", "أجرة العمل فقط") + "</small>"
        : "") +
      (a.save
        ? "<small>" +
          T("Package saving ", "توفير الباقة ") +
          money(a.save) +
          "</small>"
        : "") +
      "</div><strong>" +
      price(a, a.q) +
      "</strong>" +
      (s.tab !== 1
        ? '<button aria-label="' +
          T("Remove ", "إزالة ") +
          a.name +
          '" data-remove="' +
          a.id +
          '">' +
          ic("close", 16) +
          "</button>"
        : "") +
      "</div>"
    );
  }
  function receipt(e) {
    const isVan = s.tab === 1;
    return (
      '<div class="ticket"><div class="tickhead">' +
      ic("receipt", 23) +
      "<h2>" +
      T("Your estimate", "تقدير التكلفة") +
      "</h2>" +
      (e.items.length && !isVan
        ? '<button class="clear" data-act="clear">' +
          T("Clear", "مسح") +
          "</button>"
        : "") +
      '</div><div class="type">' +
      context() +
      "</div>" +
      (isVan
        ? '<div class="type">' +
          zones()[s.zone] +
          " · " +
          T("Tyres", "عدد الإطارات") +
          " × " +
          s.tyres +
          "</div>"
        : "") +
      (e.items.length
        ? '<div class="lines">' + e.items.map(line).join("") + "</div>"
        : '<div class="empty">' +
          ic("plus", 22) +
          T(
            "Choose a service to see your estimate here.",
            "اختر خدمة عشان تشوف التكلفة هنا.",
          ) +
          "</div>") +
      '<div class="due" aria-live="polite"><span>' +
      sumLabel(e) +
      "</span><b>" +
      total(e) +
      "</b></div>" +
      (e.items.length ? '<p class="hint">' + disclaimer(e) + "</p>" : "") +
      '<button data-act="' +
      (e.items.length ? "review" : "focus") +
      '" class="cta">' +
      (e.items.length
        ? T("Review request", "مراجعة الطلب")
        : T("Choose services", "اختيار الخدمات")) +
      ic(e.items.length ? "next" : "down", 19) +
      '</button><small class="fine">' +
      vat() +
      "</small></div>"
    );
  }
  const short = () => [
    T("Tyres", "الإطارات"),
    T("Mobile", "المتنقل"),
    T("Oil & care", "الصيانة"),
    T("Battery & AC", "بطارية ومكيّف"),
    T("Repairs", "الإصلاح"),
  ];
  const icons = ["wheel", "van", "oil", "battery", "wrench"];
  function render() {
    const e = estimate(),
      isVan = s.tab === 1;
    return (
      '<nav aria-label="' +
      T("Service categories", "فئات الخدمات") +
      '"><div class="wrap nav">' +
      tabs()
        .map(
          (name, i) =>
            '<button data-tab="' +
            i +
            '" aria-pressed="' +
            (s.tab === i) +
            '">' +
            ic(icons[i], 21) +
            '<span class="long">' +
            name +
            '</span><span class="short">' +
            short()[i] +
            "</span></button>",
        )
        .join("") +
      "</div></nav>" +
      '<div class="wrap estimator"><section class="menu"><div class="sectionhead"><h2>' +
      tabs()[s.tab] +
      "</h2><span>" +
      ic(isVan ? "van" : "pin", 16) +
      visit() +
      "</span></div>" +
      controls() +
      (isVan
        ? '<div class="vanbox"><img width="640" height="480" loading="lazy" src="/images/mobile-tyre-fitting-van-640.webp" alt=""><div><b>' +
          T("A separate mobile estimate", "عرض مستقل للخدمة المتنقلة") +
          "</b><p>" +
          T(
            "Your workshop selection stays saved while you compare.",
            "اختياراتك داخل الفرع محفوظة خلال المقارنة.",
          ) +
          "</p></div></div>"
        : "") +
      '<div class="items">' +
      services()
        .filter((a) => a.tab === s.tab)
        .map((a) =>
          isVan
            ? '<article class="item vanitem"><div class="detail"><h3>' +
              a.name +
              "</h3><p>" +
              a.info +
              '</p></div><div class="rate"><b>' +
              price(a) +
              "</b><small>" +
              a.unit +
              "</small></div></article>"
            : service(a),
        )
        .join("") +
      "</div></section>" +
      "<aside>" +
      receipt(e) +
      '<div class="why">' +
      ic("shield", 24) +
      "<div><strong>" +
      T("You approve any extras", "أي تكلفة إضافية بموافقتك") +
      "</strong><p>" +
      T(
        "We separate parts and labour and check with you before extra work.",
        "نوضح لك سعر القطع وأجرة العمل ونأخذ موافقتك على أي شغل إضافي.",
      ) +
      "</p></div></div></aside></div>" +
      '<div class="dock" data-price-dock><div aria-live="polite"><small>' +
      sumLabel(e) +
      "</small><b>" +
      total(e) +
      '</b></div><button class="cta" data-act="' +
      (e.items.length ? "review" : "focus") +
      '">' +
      (e.items.length
        ? T("Review", "مراجعة") + " (" + e.items.length + ")"
        : T("Choose services", "اختيار الخدمات")) +
      ic(e.items.length ? "next" : "down", 18) +
      "</button></div>"
    );
  }

  function request() {
    const e = estimate(),
      van = s.tab === 1;
    const txt = [
      T(
        "Price enquiry · Khalid Amin Tyres",
        "استفسار عن السعر · خالد أمين للإطارات",
      ),
      loc() + " · " + visit(),
      context(),
      [s.model, s.year].filter(Boolean).join(" "),
    ];
    if (van)
      txt.push(
        T("Visit area — ", "منطقة الزيارة — ") +
          [...new Set([zones()[s.zone], s.area.trim()].filter(Boolean))].join(
            " · ",
          ),
        T("Tyres × ", "عدد الإطارات ") + s.tyres,
      );
    if (!van && has("ours"))
      txt.push(
        T(
          "New tyres from Khalid Amin. Please quote the tyres separately.",
          "أرغب في شراء الإطارات من خالد أمين. يرجى بيان سعر الإطارات بشكل منفصل.",
        ),
      );
    if (!van)
      for (const a of e.items)
        txt.push(
          "• " +
            a.name +
            (a.qty ? " × " + a.q : "") +
            " — " +
            price(a, a.q) +
            (label(a) && !a.qty ? " (" + label(a) + ")" : ""),
        );
    txt.push(
      e.items.length > 1 || van ? sumLabel(e) + " — " + total(e) : "",
      vat(),
      !van && e.partial
        ? T(
            "Please include any parts and unpriced items in the quote.",
            "يرجى إدراج القطع والبنود غير المسعّرة في العرض.",
          )
        : "",
      van ? s.vanNote : s.note,
      van
        ? T(
            "Please confirm the visit fee, tyre price, fitting, balancing and full total before dispatch.",
            "يرجى تأكيد رسوم الانتقال وسعر الإطارات والتركيب والترصيص والمجموع قبل الإرسال.",
          )
        : T(
            "Please confirm the work and the final total before starting.",
            "يرجى تأكيد العمل والإجمالي قبل البدء.",
          ),
    );
    return txt.filter(Boolean).join("\n");
  }
  function review() {
    const van = s.tab === 1;
    return (
      '<div class="modalhead"><h2 id="price-modal-title">' +
      T("Review your request", "مراجعة طلبك") +
      '</h2><button data-act="close" aria-label="' +
      T("Close", "إغلاق") +
      '">' +
      ic("close") +
      '</button></div><div class="modbody"><div class="controls">' +
      input(
        "model",
        T("Car (optional)", "السيارة (اختياري)"),
        T("Make and model", "الماركة والموديل"),
        60,
      ) +
      input("year", T("Year (optional)", "سنة الصنع (اختياري)"), "2024", 4) +
      "</div>" +
      (van
        ? input(
            "area",
            T("Your area", "منطقتك"),
            T("Neighbourhood or landmark", "الحي أو معلم قريب"),
          )
        : "") +
      input(
        van ? "vanNote" : "note",
        T("Details (optional)", "تفاصيل إضافية (اختياري)"),
        T(
          "Tyre size, symptoms or questions",
          "مقاس الإطار أو وصف المشكلة أو أي سؤال",
        ),
        180,
      ) +
      '<pre id="price-message" tabindex="0">' +
      esc(request()) +
      "</pre>" +
      (van
        ? ""
        : '<details class="editlines"><summary>' +
          T("Edit selection", "تعديل الاختيارات") +
          "</summary>" +
          estimate().items.map(line).join("") +
          "</details>") +
      '<div class="quiet">' +
      ic("lock", 17) +
      T(
        "Review the message in WhatsApp before you send it. The workshop confirms the price and appointment.",
        "راجع الرسالة في واتساب قبل إرسالها. الورشة تؤكد لك السعر والموعد.",
      ) +
      '</div><a class="cta" data-price-wa target="_blank" rel="noopener noreferrer">' +
      T("Open WhatsApp · Dubai", "فتح واتساب فرع دبي") +
      ic("next", 18) +
      '</a><button class="cta secondary" data-act="copy">' +
      ic("copy", 18) +
      T("Copy request", "نسخ الطلب") +
      '</button><p role="status" id="price-feedback"></p></div>'
    );
  }

  return { ...menu, ic, render, estimate, review, request };
}
