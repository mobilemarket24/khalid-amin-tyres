// Avoid timing gates that could reject returning customers and autofill.
export function isFilledTrap(form: HTMLFormElement) {
  const trap = form.querySelector<HTMLInputElement>("[data-enquiry-trap]");
  if (!trap?.value.trim()) return false;
  trap.value="";
  return true;
}

export function contactNumber(value: string) {
  const raw = value.replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/[\u00a0\u202f]/g, " ").trim().replace(/[٠-٩۰-۹]/g, n => String(n.charCodeAt(0)-(n<="٩"?0x660:0x6f0)));
  if(!/^(?:\+|00)?[0-9() .-]+$/.test(raw))return "";
  const digits=raw.replace(/\D/g,"").replace(/^00/,"");
  if(/^0?5\d{8}$/.test(digits))return "971"+digits.slice(-9);
  if(/^9710?5\d{8}$/.test(digits))return "971"+digits.slice(-9);
  // Allow visitors and residents with an international WhatsApp number.
  if(!/^(?:\+|00)/.test(raw)||digits.startsWith('971'))return "";
  return /^[1-9]\d{6,14}$/.test(digits)?digits:"";
}
