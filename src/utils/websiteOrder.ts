import { readCatalogueUrl } from "./catalogueState.mjs";
import { axleInfo, suggestedUnits } from "../data/staggeredTyres";
import { bindPaidOrder } from "./chatgptAds";
import { recordSavedLead } from "./salesAnalytics";
import { translatedOrder } from "./orderLocale";
import { prepareReceipt, rememberReceipt } from "./customerReceipt";
import { setupFittingAddress } from "./fittingAddress";
import { showOrderPdf } from "./orderPdfLinks";
import { readPin, fittingWindow, uaePhone, type Fitting } from "./fitting";
import {
  aed,
  defaultQuantity,
  orderQuantities,
  orderQuote,
  paymentText,
  type OrderBranch,
} from "./tabbyEstimate";

type Submit = (
  name: string,
  args: Record<string, unknown>,
) => Promise<{ data: unknown; error: { message: string } | null }>;

export function setupWebsiteOrder(root: HTMLElement, submit: Submit) {
  if (!globalThis.crypto?.randomUUID) return;
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const form = find<HTMLFormElement>("form");
  const fields = find("[data-fields]");
  const selection = find<HTMLFieldSetElement>("[data-selection]");
  const review = find<HTMLDetailsElement>("[data-review]");
  const btn = find<HTMLButtonElement>('button[type="submit"]');
  const status = find("[data-order-status]");
  const phoneInput = find<HTMLInputElement>('[name="phone"]');
  const invalidPhone = root.dataset.lang === "ar" ? "تحقق من رقم الجوال الإماراتي." : "Check your UAE mobile number.";
  phoneInput.addEventListener("input", () => {
    phoneInput.removeAttribute("aria-invalid");
    if (status.textContent === invalidPhone) status.textContent = "";
  });
  const total = find("[data-order-total]");
  const hint = find("[data-order-quantity-hint]");
  const quantityChange = find("[data-quantity-change]");
  const more = find<HTMLAnchorElement>("[data-order-more]");
  const other = find<HTMLAnchorElement>("[data-other-qty]");
  const branches: OrderBranch[] = JSON.parse(root.dataset.stores!);
  const controls = Array.from(form.querySelectorAll<HTMLInputElement>('input[name="units"]'));
  const selected = () =>
    branches.find((b) => b.id === find<HTMLInputElement>('[name="branch"]:checked').value)!;
  const selectedUnits = () =>
    Number(form.querySelector<HTMLInputElement>('[name="units"]:checked')?.value || 0);
  const paymentChoice = find<HTMLFieldSetElement>("[data-payment-choice]");
  const tabby = find<HTMLInputElement>('[name="payment_preference"][value="tabby"]');
  const atBranch = find<HTMLInputElement>('[name="payment_preference"][value=""]');
  const paymentError = find("#kat-payment-error");
  const setLabel = document.querySelector<HTMLElement>("[data-tyre-set]");
  const promo = find<HTMLButtonElement>("[data-promo]");
  const modal = find<HTMLDialogElement>("#kat-payments");
  const fromReview = find<HTMLButtonElement>("[data-breakdown]");
  const proceed = find<HTMLButtonElement>("[data-continue]");
  const ar = root.dataset.lang === "ar";
  const ticket = prepareReceipt();
  const fourOnly = root.dataset.fourOnly === "true";
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const fit = form.querySelector<HTMLFieldSetElement>("[data-fitting]");
  const day = fit?.querySelector<HTMLInputElement>('[name="day"]');
  const time = fit?.querySelector<HTMLSelectElement>('[name="time"]');
  const area = fit?.querySelector<HTMLInputElement>('[name="area"]');
  const note = fit?.querySelector<HTMLElement>("[data-slot-hint]");
  const mobile = () => fit?.querySelector<HTMLInputElement>('[value="mobile"]')?.checked === true;
  const address = fit && setupFittingAddress(fit, ar, () => selected().id);
  const today = fit?.querySelector<HTMLButtonElement>("[data-today]");
  const tomorrow = fit?.querySelector<HTMLButtonElement>("[data-tomorrow]");
  const later = fit?.querySelector<HTMLButtonElement>("[data-later]");
  function updateFitting() {
    if (!fit || !day || !time || !area || !note) return;
    address?.sync(mobile());
    const now = Date.now();
    const slots = fittingWindow(day.value, now);
    const nextDay = fittingWindow("", now + 86400_000).min;
    today!.disabled = !fittingWindow(slots.min, now).times.length;
    today!.setAttribute("aria-pressed",String(day.value === slots.min));
    tomorrow!.setAttribute("aria-pressed",String(day.value === nextDay));
    later!.setAttribute("aria-pressed",String(!day.value));
    if (day.min !== slots.min) day.min = slots.min;
    if (day.max !== slots.max) day.max = slots.max;
    // Always check expiry, but keep the native picker intact if the list is current.
    const prompt = day.value ? t("Choose time", "اختر الوقت") : t("Arrange later", "بالتنسيق");
    if (time.options.length !== slots.times.length + 1 || time.options[0]?.text !== prompt ||
        slots.times.some((value, i) => time.options[i + 1].value !== value)) {
      const previous = time.value;
      time.replaceChildren(new Option(prompt, ""), ...slots.times.map(value => new Option(value, value)));
      time.value = slots.times.includes(previous) ? previous : "";
    }
    time.disabled = !day.value || slots.times.length === 0;
    time.required = !!day.value;
    const unavailable = !!day.value && !slots.times.length;
    const message = unavailable
      ? t(
          "No more times for this date. Choose another day.",
          "لا توجد أوقات متبقية في هذا اليوم. اختر يوماً آخر.",
        )
      : t(
          "Your appointment is subject to branch confirmation.",
          "يصبح الموعد مؤكداً بعد تواصل الفرع معك.",
        );
    if (note.textContent !== message) note.textContent = message;
    day.setCustomValidity(unavailable ? message : "");
  }
  for (const [button, offset] of [[today,0],[tomorrow,1],[later,null]] as const) {
    button?.addEventListener("click", () => {
      day!.value = offset === null ? "" : fittingWindow("", Date.now()+offset*86400_000).min;
      updateFitting();
    });
  }
  window.addEventListener("pageshow", updateFitting);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !form.hidden && !busy) updateFitting();
  });
  day?.addEventListener("change", updateFitting);
  fit?.querySelectorAll('[name="fitting"]').forEach((el) =>
    el.addEventListener("change", () => {
      updateFitting();
      show();
    }),
  );
  updateFitting();
  let busy = false;
  const cents = Math.round(Number(root.dataset.unit) * 100);
  const axle = axleInfo(root.dataset.slug);
  const current = () => {
    const qty = selectedUnits();
    if (axle && qty !== 1 && qty !== 2) return null;
    return orderQuote(cents, qty, selected(), fourOnly);
  };
  const check = t("Confirm stock first", "أكّد التوفر أولاً");
  const learn = t("View estimated payments", "عرض الدفعات التقديرية");
  const request = t("Request a stock check", "طلب التحقق من التوفر");
  const reviewText = t("Reserve without a deposit", "احجز بدون دفعة مقدمة");
  const blocked = new Set<string>();
  let stalePrice = false;
  const languageLinks = root.ownerDocument.querySelectorAll<HTMLAnchorElement>("a[data-language-switch]");
  function syncLanguage() {
    if (form.hidden) return;
    for (const link of languageLinks) {
      link.href = translatedOrder(link.href, selected().id, selectedUnits(), review.open && !review.hidden);
    }
  }
  const contact = find<HTMLFieldSetElement>("[data-confirm-panel]");
  const service = root.querySelector<HTMLElement>("[data-service-panel]");
  const heading = find("[data-booking-heading]");
  const received = find("[data-order-success]");
  const trigger = find("[data-place-order]");
  const thumb = find<HTMLImageElement>("[data-order-thumb]");
  const photo = document.querySelector<HTMLImageElement>("#productMainImage");
  const image = photo?.currentSrc || photo?.src;
  type Step = "selection" | "service" | "review";
  let step: Step = "selection";
  let prepareReview: number | undefined;
  function go(next: Step, scroll = true) {
    if (form.hidden || (busy && next !== "selection")) return;
    if (review.hidden || next === "selection") next = "selection";
    if (!service && next === "service") next = "review";
    step = next;
    selection.hidden = next !== "selection";
    if (review.open !== (next !== "selection")) review.open = next !== "selection";
    if (service) service.hidden = next !== "service";
    if (prepareReview !== undefined) {
      window.cancelIdleCallback(prepareReview);
      prepareReview = undefined;
    }
    contact.disabled = contact.inert = contact.hidden = next !== "review";
    heading.textContent = next === "service" ? t("Choose your service", "اختر الخدمة")
      : t("Review your request", "راجع طلبك");
    if (image && review.open && !thumb.hasAttribute("src")) {
      thumb.onerror = () => { thumb.hidden = true; };
      thumb.src = image;
      thumb.hidden = false;
    }
    if (next === "service") {
      updateFitting();
      // Lay out the next panel only in spare time. It stays clipped, inert
      // and excluded from validation until the customer requests review.
      if (typeof window.requestIdleCallback === "function" && "inert" in HTMLElement.prototype) {
        prepareReview = window.requestIdleCallback(() => {
          prepareReview = undefined;
          if (step === "service" && review.open && !form.hidden) contact.hidden = false;
        });
      }
    }
    syncLanguage();
    if (scroll) {
      const focusTarget = review.open ? heading : (review.hidden ? find('[name="branch"]:checked') : trigger);
      focusTarget.focus({ preventScroll:true });
      root.scrollIntoView({block:"start",behavior:"instant"});
    }
  }
  function start() {
    if (busy || form.hidden || review.hidden) return;
    status.textContent = "";
    go(fit ? "service" : "review");
  }
  trigger.addEventListener("click", e => {e.preventDefault(); start();});
  review.addEventListener("toggle", () => {
    if (form.hidden || busy) return;
    if (!review.open && step !== "selection") go("selection");
    else if (review.open && step === "selection") start();
  });
  root.querySelectorAll("[data-back-selection]").forEach(button => button.addEventListener("click", () => {
    if (busy) return;
    status.textContent = "";
    go("selection");
  }));
  function describeService(destination: string | null) {
    if (!fit) return;
    find("[data-review-service]").textContent = mobile() ? t("Mobile fitting","تركيب متنقل") : t("At the branch","في الفرع");
    find("[data-address-line]").hidden = !destination;
    find("[data-review-address]").textContent = readPin(destination)
      ? t("Map pin selected","موقع محدد على الخريطة") : destination || "";
    find("[data-review-appointment]").textContent = day?.value && time?.value
      ? new Intl.DateTimeFormat(ar ? "ar-AE-u-nu-latn" : "en-GB", {day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(day.value+"T00:00:00Z"))
        + " · " + time.value + t(" UAE"," بتوقيت الإمارات")
      : t("Arrange with the branch","بالتنسيق مع الفرع");
  }
  if (fit) {
    find("[data-edit-service]").addEventListener("click", () => {
      if (busy) return;
      status.textContent = "";
      go("service");
    });
    // Hidden controls still belong to the real reservation. Show their step
    // before reporting invalid addresses or appointments that just expired.
    fit.addEventListener("invalid", () => {
      if (step === "review" && !busy) go("service");
    },true);
    find("[data-to-review]").addEventListener("click", () => {
      if (busy || step !== "service") return;
      updateFitting();
      const destination = mobile() ? address?.value() : null;
      if (mobile() && !destination) return;
      for (const control of fit.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input,select")) {
        if (!control.reportValidity()) return;
      }
      status.textContent = "";
      describeService(destination ?? null);
      // Branch, quantity and fitting changes already refreshed the quote.
      // Only the address and appointment are new at this step.
      go("review");
    });
  }
  window.addEventListener("pageshow", syncLanguage);
  let paymentBranch: string | undefined;
  function showPaymentAction(known: boolean) {
    find("[data-tabby-hint]").hidden = paymentChoice.disabled || !tabby.checked;
    btn.textContent = busy
      ? t("Sending…", "جارٍ الإرسال…")
      : !known
        ? tabby.checked
          ? t("Request stock check before Tabby link", "طلب تأكيد التوفر قبل رابط تابي")
          : request
        : tabby.checked
          ? t("Request Tabby link · No payment now", "طلب رابط تابي · بدون دفع الآن")
          : t("Send request · No payment now", "إرسال الطلب دون دفع الآن");
  }
  function show() {
    const branch = selected(),
      qty = selectedUnits(),
      plan = current();
    const valid = !!plan && !stalePrice;
    const payments = valid ? plan.payments : null;
    const supports = valid && branch.tabby && !blocked.has(branch.id);
    const known = valid && !plan.check;
    const line = payments && supports ? paymentText(payments, ar) : "";
    const quantityLabel = axle
      ? (axle.side === "front" ? t("Front tyres", "الإطارات الأمامية") : t("Rear tyres", "الإطارات الخلفية"))
      : root.dataset.orderUnit === "set" ? t("Sets (2 front + 2 rear)", "أطقم (٢ أمامي + ٢ خلفي)") : t("Qty", "الكمية");
    const summary = [branch.label, quantityLabel + " " + qty].join(" · ");
    const label = mobile() ? t("Tyres only", "الإطارات فقط") : t("Order total", "إجمالي الطلب");
    const amount = known ? aed(plan.total, ar) : t("Check first", "تحقّق أولاً");
    selection.disabled = busy;
    btn.disabled = busy || !valid;
    // A payment preference belongs to the branch where it was chosen.
    if (!supports || paymentBranch !== branch.id) {
      atBranch.checked = tabby.checked = false;
      paymentError.hidden = true;
    }
    paymentBranch = branch.id;
    atBranch.required = tabby.required = supports;
    paymentChoice.hidden = !supports;
    paymentChoice.disabled = busy || !supports;
    showPaymentAction(known);
    find("[data-order-label]").textContent = label;
    total.textContent = amount;
    find("[data-review-summary]").textContent = summary + (known ? " × " + aed(cents,ar) : " · " + check);
    const areaLabel = branch.id === "dubai" ? t("Al Quoz 1","القوز 1")
      : branch.id === "sharjah" ? t("Industrial Area 4","الصناعية 4") : "";
    find("[data-review-branch]").textContent = [branch.label,areaLabel].filter(Boolean).join(" · ");
    find("[data-confirm-label]").textContent = label;
    find("[data-confirm-total]").textContent = amount;
    find("[data-fee-note]").hidden = !mobile();
    find("[data-review-caption]").hidden = !known;
    if (service) {
      find("[data-service-label]").textContent = label;
      find("[data-service-total]").textContent = amount;
    }
    find("[data-review-label]").textContent = known ? reviewText : request;
    promo.hidden = !supports;
    find("[data-plan-text]").textContent = line || check;
    find("[data-plan-info]").textContent = line
      ? t(
          "Estimate only. Tabby confirms eligibility, dates and any fees.",
          "المبالغ تقديرية. تحدّد تابي الأهلية ومواعيد الدفع وأي رسوم قد تنطبق.",
        )
      : t(
          "The branch will confirm the quantity before arranging a payment link.",
          "سيؤكد الفرع توفر الكمية قبل ترتيب رابط الدفع.",
        );
    find("[data-plan-cta]").textContent = line ? learn : t("How it works", "كيف يتم الدفع؟");
    fromReview.textContent = line ? t("Estimate · ", "تقدير · ") + line : check;
    find("#kat-title").textContent = line ? t("Estimated payments", "الدفعات التقديرية") : check;
    find("[data-plan-summary]").textContent = summary;
    find("[data-schedule]").hidden = !line;
    find("[data-visit]").hidden = !mobile();
    find("[data-sum-label]").textContent = label;
    find("[data-sum]").textContent = line ? amount : "";
    root.querySelectorAll("[data-instalment]").forEach((row, i) => {
      row.textContent = payments && supports ? aed(payments[i], ar) : "";
    });
    review.hidden = !valid;
    if (!valid && step !== "selection") go("selection");
    syncLanguage();
    hint.hidden = valid && (known || supports);
    hint.textContent = invalidMessage();
    more.hidden = valid || !branch.whatsapp;
    function invalidMessage() {
      if (stalePrice)
        return t(
          "Price changed. Refresh the page to check the new price.",
          "تغير السعر. حدّث الصفحة لمعرفة السعر الجديد.",
        );
      if (axle && !plan && !selectedUnits() && controls.some(input => !input.disabled))
        return t(
          "Select an available quantity for this axle. The other axle uses a different size.",
          "اختر الكمية المتاحة لهذا المحور. يختلف مقاس المحور الآخر.",
        );
      if (!plan)
        return t(
          "Check this quantity with the branch or choose another quantity.",
          "تحقّق من الكمية مع الفرع أو اختر كمية أخرى.",
        );
      return !known ? check : "";
    }
  }
  function updateBranch(initial = false) {
    const branch = selected();
    const available = orderQuantities(branch.stock, fourOnly).filter(n => !axle || n <= 2);
    const previous = selectedUnits();
    const requested = initial ? readCatalogueUrl(location.href).searchParams.get("units") : null;
    // A saved four-of-one-size link must never become a different order silently.
    const next = axle && requested !== null && !available.some(n => String(n) === requested)
      ? 0 : initial ? defaultQuantity(available, requested || suggestedUnits(root.dataset.slug))
      : axle ? previous : previous || defaultQuantity(available);
    quantityChange.hidden = !requested || !next || String(next) === requested;
    for (const control of controls) {
      const n = Number(control.value);
      control.disabled = !available.includes(n);
      control.closest("label")!.hidden = control.disabled;
      control.checked = !control.disabled && next === n;
    }
    if (setLabel) setLabel.textContent = setLabel.dataset[branch.id] || setLabel.dataset.tyreSet || "";
    for (const link of [more, other]) {
      link.hidden = !branch.whatsapp;
      if (branch.whatsapp) link.href = branch.whatsapp;
      else link.removeAttribute("href");
    }
    show();
  }
  selection.addEventListener("change", (e) => {
    status.textContent = "";
    quantityChange.hidden = true;
    if ((e.target as HTMLInputElement).name === "branch") updateBranch();
    else show();
  });
  paymentChoice.addEventListener("invalid", () => { paymentError.hidden = false; }, true);
  paymentChoice.addEventListener("change", () => {
    status.textContent = "";
    paymentError.hidden = true;
    showPaymentAction(current()?.check === false);
  });
  const openPayments = (inside: boolean) => {
    if (!selected().tabby || blocked.has(selected().id) || !current() || busy || stalePrice) return;
    proceed.textContent = inside ? t("Back to order", "العودة للطلب") : current()!.check ? request : reviewText;
    proceed.onclick = () => {
      modal.close();
      if (!inside) start();
    };
    modal.showModal();
    modal.scrollTop = 0;
  };
  promo.onclick = () => openPayments(false);
  fromReview.onclick = () => openPayments(true);
  find("[data-close]").onclick = () => modal.close();
  modal.addEventListener("click", (e) => {
    if (e.target !== modal) return;
    const box = modal.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      modal.close();
  });
  const downloads = root.querySelector<HTMLElement>("[data-order-downloads]");
  const pdfActions = root.querySelector<HTMLElement>("[data-order-pdf-actions]");
  const retry = root.querySelector<HTMLButtonElement>("[data-order-pdf-retry]");
  const pdfStatus = root.querySelector<HTMLElement>("[data-order-pdf-status]");
  async function preparePdf(confirmed: {
    ref: string;
    product: string;
    units: number;
    unit: number;
    total: number;
    branch: string;
    customer: string;
    ar: boolean;
    fitting: Fitting | null;
  }) {
    if (!pdfActions || !downloads || !retry || !pdfStatus) return;
    retry.hidden = true;
    pdfStatus.textContent = ar ? "جارٍ تجهيز الفاتورة الأولية…" : "Preparing your pro forma PDF…";
    try {
      const { websiteOrderPdf } = await import("./websiteOrderPdf");
      const blob = await websiteOrderPdf(confirmed);
      showOrderPdf(pdfActions, blob, confirmed.ref);
      downloads.hidden = false;
      pdfStatus.textContent = "";
    } catch {
      pdfStatus.textContent = ar
        ? "تم تسجيل الطلب. تعذر تجهيز الملف."
        : "Order saved. Could not prepare the PDF.";
      retry.onclick = () => void preparePdf(confirmed);
      retry.hidden = false;
    }
  }
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (step !== "review" || form.hidden || fit?.querySelector("[data-pin-dialog][open]")) return;
    const quote = current();
    if (busy || !quote || stalePrice || !review.open || !form.reportValidity()) return;
    updateFitting();
    const destination = mobile() ? address?.value() : null;
    if (mobile() && !destination) return;
    if (!form.reportValidity()) return;
    describeService(destination ?? null);
    const fitting: Fitting | null = fit
      ? {
          mode: mobile() ? "mobile" : "branch",
          area: destination ?? null,
          day: day?.value || null,
          time: time?.value || null,
        }
      : null;
    const wantsTabby = tabby.checked && !paymentChoice.disabled && selected().tabby;
    const v = new FormData(form);
    busy = true;
    show();
    status.textContent = ar ? "جارٍ تسجيل الطلب…" : "Submitting order…";
    const phone = uaePhone(String(v.get("phone")));
    if (!phone) {
      busy = false;
      show();
      status.textContent = invalidPhone;
      phoneInput.setAttribute("aria-invalid","true");
      phoneInput.focus();
      return;
    }
    phoneInput.removeAttribute("aria-invalid");
    const quantity = selectedUnits();
    const expected = quote.total / 100;
    const branch = selected().label;
    const customer = String(v.get("name")).trim().replace(/\s+/g, " ");
    let saved = false;
    fields.inert = true;
    if (fit) fit.disabled = true;
    try {
      const {id,proof} = await ticket;
      const args = {
        p_id: id,
        p_slug: root.dataset.slug,
        p_branch: v.get("branch"),
        p_units: quantity,
        p_name: customer,
        p_phone: phone,
        p_language: ar ? "ar" : "en",
        p_contact: v.get("contact") === "on",
        p_expected_total: expected,
      };
      const { data, error } = fitting
        ? await submit("website_submit_order_v3", {
            ...args,
            p_preference: wantsTabby ? "tabby" : null,
            p_fitting: fitting.mode,
            p_area: fitting.area,
            p_day: fitting.day,
            p_time: fitting.time,
          })
        : await submit(wantsTabby ? "website_submit_order_v2" : "website_submit_order", {
            ...args,
            ...(wantsTabby ? { p_preference: "tabby" } : {}),
          });
      if (error?.message === "invalid_fitting") {
        if (fit) {
          busy = false;
          go("service");
        }
        status.textContent = t(
          "Check your area and choose a future time in the UAE.",
          "تحقّق من المنطقة واختر موعداً قادماً بتوقيت الإمارات.",
        );
        return;
      }
      if (error?.message === "item_unavailable") {
        selected().stock = 0;
        if (setLabel) setLabel.dataset[selected().id] = t("Check first", "تحقّق أولاً");
        updateBranch();
        status.textContent = t(
          "This quantity could not be confirmed for this branch. Check with the branch on WhatsApp or choose another branch.",
          "تعذر تأكيد هذه الكمية في هذا الفرع. استفسر من الفرع عبر واتساب أو اختر فرعاً آخر.",
        );
        return;
      }
      if (error?.message === "tabby_unavailable") {
        blocked.add(selected().id);
        status.textContent = t(
          "Tabby is not available for this branch right now. Choose another branch or arrange payment directly.",
          "تابي غير متاحة لهذا الفرع حالياً. اختر فرعاً آخر أو رتّب الدفع مباشرةً مع الفرع.",
        );
        return;
      }
      if (error?.message === "price_changed") {
        stalePrice = true;
        const catalogPrice = document.querySelector<HTMLElement>("[data-catalog-price]");
        if (catalogPrice) catalogPrice.hidden = true;
        status.textContent = t(
          "The price has changed. Refresh the page to review the current price before trying again.",
          "تغير السعر. حدّث الصفحة لمراجعة السعر الحالي قبل إعادة المحاولة.",
        );
        return;
      }
      if (error || typeof data !== "string" || !/^WEB-[A-F0-9]{32}$/.test(data)) throw Error("request");
      saved = true;
      recordSavedLead({
        branch: args.p_branch, form: quote.check ? "stock_check" : "website_order",
        reference: data, fitting: fitting?.mode, slug: args.p_slug, units: quantity,
      });
      if (proof) bindPaidOrder(proof);
      // Only a saved WEB reference reaches this panel. Keep the reviewed
      // product and amount independent of the reset form and PDF download.
      received.append(find("[data-booking-item]"), find("[data-booking-summary]"));
      received.hidden = false;
      form.hidden = true;
      form.reset();
      address?.sync(false);
      status.textContent = wantsTabby
        ? t(
            `Order ${data} received. Tabby requested. No payment was taken.`,
            `سُجّل الطلب ${data} وطُلِب الدفع عبر تابي. لم يُخصم أي مبلغ.`,
          )
        : t(`Order ${data} received. No payment was taken.`, `سُجّل الطلب ${data}. لم يُخصم أي مبلغ.`);
      if (quote.check)
        status.textContent += t(
          " Stock is not reserved. The branch will confirm the quantity.",
          " لم تُحجز الكمية. سيؤكد الفرع التوفر.",
        );
      if (proof) rememberReceipt({proof,ref:data,name:customer,phone});
      find("[data-received-title]").focus({preventScroll:true});
      root.scrollIntoView({block:"start",behavior:"instant"});
      void preparePdf({
        fitting,
        ar,
        ref: data,
        product: root.dataset.product ?? "",
        units: quantity,
        unit: cents / 100,
        total: expected,
        branch,
        customer,
      });
    } catch {
      status.textContent = ar
        ? "تعذر التسجيل. حدّث الصفحة للتحقق من السعر والتوفر أو تواصل عبر واتساب."
        : "Could not confirm the order. Retry, or check price and availability with the branch on WhatsApp.";
    } finally {
      if (!saved) {
        if (fit) fit.disabled = false;
        fields.inert = false;
        busy = false;
        show();
      }
    }
  });
  // A set can link to its own order panel for a specific branch. A
  // fragment navigation does not reload the page or run setup again.
  function applyOrderLink(initial: boolean) {
    if (busy || form.hidden) return;
    const entry = readCatalogueUrl(location.href);
    if (!initial && entry.hash !== "#order") return;
    const city = entry.searchParams.get("branch");
    for (const input of form.querySelectorAll<HTMLInputElement>('[name="branch"]')) {
      if (input.value !== city || input.checked) continue;
      input.checked = true;
      if (!initial) input.dispatchEvent(new Event("change", { bubbles:true }));
    }
    if (initial || entry.searchParams.has("units")) updateBranch(true);
    if (entry.hash === "#order" && !review.hidden) {
      if (quantityChange.hidden && (entry.searchParams.has("branch") || entry.searchParams.has("units"))) start();
      else go("selection");
    }
  }
  root.dataset.bookingReady = "true";
  fields.hidden = false;
  go("selection",false);
  applyOrderLink(true);
  window.addEventListener("hashchange", () => applyOrderLink(false));
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href*="#order;"]')) {
    if (link.pathname !== location.pathname || link.origin !== location.origin) continue;
    link.addEventListener("click", event => {
      if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (link.href === location.href) applyOrderLink(false);
    });
  }
}
