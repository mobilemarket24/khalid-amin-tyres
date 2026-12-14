export type Fitting = { mode: "mobile" | "branch"; area: string | null; day: string | null; time: string | null };

export function fittingLabel(f: Fitting, ar = false) {
  const place = f.mode === "mobile"
    ? (ar ? "تركيب متنقل" : "Mobile fitting") + " · " + f.area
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
