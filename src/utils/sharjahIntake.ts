import { uaePhone } from "./fitting.ts";

// The full contact form also serves international visitors. The quick quote
// remains UAE-only. Never repair a malformed local number into a foreign one.
export function sharjahContactNumber(raw: string): string {
  const digits = raw.trim().replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) - (c <= "٩" ? 0x660 : 0x6f0)))
    .replace(/[()\s-]/g, "");
  if (!/^\+?[0-9]+$/.test(digits)) return "";
  const n = digits.replace(/^(?:\+|00)/, "");
  if (n.startsWith("971") || !/^(?:\+|00)/.test(digits)) return uaePhone(digits);
  return /^[1-9]\d{7,14}$/.test(n) ? n : "";
}

type Failure = { code?: string; message?: string } | null;
type Attempt = { id: string; reference: string; retry: boolean };

// One pending submission per mounted form. The UUID is private to the write
// path. The unrelated reference is the existing analytics matching token.
// No form fields, phone numbers or IDs are persisted in browser storage.
export function sharjahIntake() {
  let pending: { key: string; id: string; reference: string } | undefined;
  return {
    start(fields: readonly string[]): Attempt {
      const key = JSON.stringify(fields);
      const retry = !!pending && pending.key === key;
      if (!pending || !retry) {
        pending = {
          key, id: crypto.randomUUID(),
          reference: "Q-" + crypto.randomUUID().replaceAll("-", "").slice(0, 20).toUpperCase(),
        };
      }
      return { id: pending.id, reference: pending.reference, retry };
    },
    // A previous INSERT may have committed before its response was lost.
    // Accept only the same pending UUID and the known leads PK on retry.
    // Keep using INSERT only. No SELECT, UPDATE, upsert or extra grants.
    result(attempt: Attempt, error: Failure): Failure {
      if (attempt.id !== pending?.id) throw new Error("Unexpected quote attempt");
      if (error) {
        const duplicate = error.code === "23505" && error.message?.includes('"leads_pkey"');
        if (!(attempt.retry && duplicate)) {
          // Only a transport failure might hide a committed write. Explicit
          // PostgreSQL rejections must never turn into success on a retry.
          if (error.code && /^[0-9A-Z]{5}$/.test(error.code)) pending = undefined;
          return error;
        }
      }
      pending = undefined;
      return null;
    },
    clear() { pending = undefined; }
  };
}
