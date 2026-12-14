export function searchCode(q: string) {
  return q.toLowerCase().replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) - (c <= "٩" ? 0x660 : 0x6f0)))
    .replace(/[\s.,()_\-/]+/g,"");
}

export type BatteryRequest = {
  ar: boolean; service: "mobile"|"shop"; reason: "replace"|"check"|"start";
  car: string; year: string; area: string; battery: string;
};

export function batteryMessage({ar, service, reason, car, year, area, battery}: BatteryRequest) {
  const t=(en:string,arabic:string)=>ar?arabic:en;
  return [
    t("Hello, Khalid Amin Tyres Dubai.","مرحباً فريق خالد أمين في دبي،"),
    {replace:t("I need a battery replacement quote.","أرغب في عرض سعر لتبديل البطارية."),
     start:t("My car won’t start. I need assistance.","سيارتي لا تعمل وأحتاج إلى المساعدة."),
     check:t("I’d like a battery test.","أرغب في فحص البطارية.")}[reason],
    service==="mobile" ? t("Mobile service in Dubai","خدمة متنقلة في دبي")+" · "+area.trim() : t("At the Al Quoz workshop","في ورشة القوز"),
    [car.trim(),year].filter(Boolean).join(" · "),
    battery ? t("Please check this option","يرجى التأكد من ملاءمة هذا الخيار")+" — "+battery : "",
    t("Please confirm availability, total cost and timing.","يرجى تأكيد التوفر والتكلفة الإجمالية والوقت المناسب.")
  ].filter(Boolean).join("\n");
}
