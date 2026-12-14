import {fittingLabel, type Fitting} from "./fitting";

type OrderSummary = { original?: boolean; fitting?: Fitting | null; ar: boolean; ref: string; product: string; units: number; unit: number; total: number; branch: string; customer: string };

const encoder = new TextEncoder();
function a4(jpeg: Uint8Array<ArrayBuffer>, width: number, height: number): Blob {
  const parts: Array<Uint8Array<ArrayBuffer>> = [];
  const offsets = [0];
  let length = 0;
  function push(piece: string | Uint8Array<ArrayBuffer>) {
    const bytes = typeof piece === "string" ? encoder.encode(piece) : piece;
    parts.push(bytes);
    length += bytes.byteLength;
  }
  function object(n: number, body: string, stream?: string | Uint8Array<ArrayBuffer>) {
    offsets[n] = length;
    push(n + " 0 obj\n" + body);
    if (stream !== undefined) { push("\nstream\n"); push(stream); push("\nendstream"); }
    push("\nendobj\n");
  }
  push("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, "<< /Type /Pages /Count 1 /Kids [3 0 R] >>");
  object(3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>");
  const draw = "q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ";
  object(4, "<< /Length " + draw.length + " >>", draw);
  object(5, "<< /Type /XObject /Subtype /Image /Width " + width + " /Height " + height +
    " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jpeg.byteLength + " >>", jpeg);
  const start = length;
  push("xref\n0 6\n0000000000 65535 f \n");
  for (let i = 1; i <= 5; i++) push(String(offsets[i]).padStart(10, "0") + " 00000 n \n");
  push("trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + start + "\n%%EOF\n");
  return new Blob(parts, { type: "application/pdf" });
}

export async function websiteOrderPdf(order: OrderSummary): Promise<Blob> {
  const ar = order.ar;
  const label = (en: string, arabic: string) => ar ? arabic : en;
  const canvas = document.createElement("canvas");
  canvas.lang = ar ? "ar" : "en";
  const w = 794, h = 1123;
  canvas.width = w * 2; canvas.height = h * 2;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Canvas is unavailable");
  const ctx = context;
  ctx.scale(2, 2);
  const color = "#242427";
  const muted = "#5a5a61";
  function text(value: string, y: number, opt: { size?: number; fill?: string; weight?: number; ltr?: boolean } = {}) {
    ctx.direction = ar && !opt.ltr ? "rtl" : "ltr";
    ctx.textAlign = ar ? "right" : "left";
    ctx.font = (opt.weight ?? 500) + " " + (opt.size ?? 23) + "px Arial, Tahoma, sans-serif";
    ctx.fillStyle = opt.fill ?? color;
    ctx.fillText(value, ar ? w - 58 : 58, y, w - 116);
  }
  function rect(x: number, y: number, ww: number, hh: number, fill: string) {
    ctx.fillStyle = fill; ctx.fillRect(x, y, ww, hh);
  }
  function line(name: string, value: string, y: number, latin = false) {
    text(name, y, { size: 18, fill: muted, weight: 600 });
    text(value, y + 34, { size: 24, weight: 700, ltr: latin });
  }
  const money = (n: number) => "AED " + n.toLocaleString("en-AE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  rect(0, 0, w, h, "#ffffff");
  rect(0, 0, w, 166, "#171719");
  rect(0, 0, w, 10, "#ffcb3f");
  text("KHALID AMIN TYRES", 72, { size: 33, fill: "#ffffff", weight: 800, ltr: true });
  text(label("Dubai & Sharjah", "دبي والشارقة"), 117, { fill: "#f1ede2", size: 23 });
  text(label("Pro forma invoice", "فاتورة أولية"), 226, { size: 42, weight: 800 });
  rect(54, 253, w - 108, 61, "#fff1c5");
  text(order.original ? label("ORIGINAL ORDER  ·  NOT A PAYMENT RECEIPT", "الطلب الأصلي  ·  ليس إيصال دفع") : label("UNPAID  ·  NO PAYMENT TAKEN", "غير مدفوع  ·  لم يُخصم أي مبلغ"), 291, { size: 24, weight: 800 });
  line(label("Order reference", "رقم الطلب"), order.ref, 351, true);
  line(label("Customer", "العميل"), order.customer, 431);
  line(label("Branch", "الفرع"), order.branch, 511);
  line(label("Product", "المنتج"), order.product, 591, true);
  line(label("Quantity × unit price", "الكمية × سعر الوحدة"), order.units + " × " + money(order.unit), 671, true);
  rect(54, 755, w - 108, 137, "#f3f3f4");
  line(order.original ? label("Original order amount","مبلغ الطلب الأصلي") : order.fitting?.mode==="mobile" ? label("Tyres only · unpaid", "الإطارات فقط · غير مدفوع") : label("Order total · unpaid", "إجمالي الطلب · غير مدفوع"), money(order.total), 803, true);
  text(label("This is not a tax invoice or payment receipt.", "هذه ليست فاتورة ضريبية ولا إيصال دفع."), 950, { size: 20, weight: 700 });
  text(order.original ? label("Check your account for the latest payment status.","راجع حسابك لمعرفة حالة الدفع الحالية.") : label("The branch will contact you to confirm stock, payment and fitting.", "سيتواصل معك الفرع لتأكيد التوفر والدفع والتركيب."), 991, { size: 18, fill: muted });
  if(order.fitting){
    text(fittingLabel(order.fitting,ar), 1034, {size:18,weight:700});
    text(order.fitting.mode==="mobile" ? label("Time and any mobile fee subject to confirmation.", "الموعد وأي رسوم للزيارة بانتظار التأكيد.") : label("Appointment subject to confirmation.", "الموعد بانتظار التأكيد."),1064,{size:16,fill:muted});
  }
  text("khalidamintyres.com", 1100, { size: 19, ltr: true });
  const photo = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not render summary")), "image/jpeg", 0.89));
  return a4(new Uint8Array(await photo.arrayBuffer()), canvas.width, canvas.height);
}
