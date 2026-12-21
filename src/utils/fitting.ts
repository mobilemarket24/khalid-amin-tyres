export type Fitting = { mode: "mobile" | "branch"; area: string | null; day: string | null; time: string | null };

// Preserve the v3 area field and the customer's optional entrance directions.
// This is a customer-selected point, never proof of location or service coverage.
export type Pin = {lat:number; lng:number};
export function nearUAE(p:Pin) {
  return Number.isFinite(p.lat) && Number.isFinite(p.lng) &&
    p.lat >= 22 && p.lat <= 27 && p.lng >= 51 && p.lng <= 57;
}
export function pinArea(pin:Pin, directions="") {
  const note = directions.trim();
  if (!nearUAE(pin) || note.length > 38 || /[<>\u0000-\u001f\u007f]/.test(note)) return null;
  return "GPS:"+pin.lat.toFixed(6)+","+pin.lng.toFixed(6)+(note?" · "+note:"");
}
export function readPin(area?:string|null) {
  if (typeof area !== "string" || area.length > 64) return null;
  const match = /^GPS:(\d{2}\.\d{6}),(\d{2}\.\d{6})(?: · (.+))?$/.exec(area);
  if (!match) return null;
  const pin = {lat:Number(match[1]),lng:Number(match[2]),note:match[3] || ""};
  return pinArea(pin,pin.note) === area ? pin : null;
}
export function fittingMapUrl(f:Fitting) {
  const pin = f.mode === "mobile" && readPin(f.area);
  return pin ? "https://www.google.com/maps/search/?api=1&query="+
    encodeURIComponent(pin.lat.toFixed(6)+","+pin.lng.toFixed(6)) : null;
}

export function fittingLabel(f: Fitting, ar = false) {
  const pin = readPin(f.area);
  const address = pin ? (ar ? "موقع محدد على الخريطة" : "Map pin selected") : f.area;
  const place = f.mode === "mobile"
    ? (ar ? "تركيب متنقل" : "Mobile fitting") + " · " + address
    : ar ? "التركيب في الفرع" : "In-store fitting";
  const slot = f.day && f.time
    ? (ar ? "الموعد المطلوب " : "Requested ") + f.day + " · " + f.time
    : ar ? "الموعد بالتنسيق مع الفرع" : "Time to arrange";
  return place + "  /  " + slot;
}

// The UAE stays on UTC+4 year-round, irrespective of the visitor's time zone.
export function fittingWindow(day: string, now = Date.now()) {
  const local = now + 4 * 3600_000;
  const min = new Date(local).toISOString().slice(0,10);
  const max = new Date(local + 30 * 86400_000).toISOString().slice(0,10);
  const times: string[] = [];
  if (day >= min && day <= max) {
    for (let i=18; i<=45; i++) {
      const time = String(Math.floor(i/2)).padStart(2,"0") + (i%2 ? ":30" : ":00");
      if (Date.parse(day+"T"+time+":00+04:00") > now) times.push(time);
    }
  }
  return {min, max, times};
}
export function uaePhone(value: string) {
  const phone = value.replace(/[٠-٩۰-۹]/g, c=>String(c.charCodeAt(0)-(c<="٩"?0x660:0x6f0)))
    .replace(/[\s()+-]/g,"").replace(/^00971/,"971").replace(/^0?5(?=\d{8}$)/,"9715");
  return /^9715\d{8}$/.test(phone) ? phone : "";
}
