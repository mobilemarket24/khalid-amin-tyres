// One locale-independent identity policy for tyre and rim Product JSON-LD.
// A correct checksum does NOT establish manufacturer assignment.
const text = (value) => typeof value === "string" ? value.trim() : "";
const placeholder = /^(?:unknown|unbranded|generic|n\/?a|none|null|not available|no brand|-)$/i;
const clean = (value) => {
  const s = text(value);
  return s && !placeholder.test(s) ? s : undefined;
};

export function validGtin(value) {
  const s = text(value);
  if (!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(s) || /^(\d)\1+$/.test(s)) return undefined;
  const digits = [...s].map(Number);
  const check = digits.pop();
  const sum = digits.reverse().reduce((n, d, i) => n + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - sum % 10) % 10 === check ? s : undefined;
}
export function validMpn(value) {
  const s = clean(value);
  return s && s.length <= 70 && !/^KAT[-_]/i.test(s) ? s : undefined;
}

// Bind evidence to the precise catalogue record, including OE/XL markings in
// the title, the manufacturer's brand link, DOT year, wheel finish and offset.
// Price, quantity, locale and SEO copy deliberately do not enter the signature.
// This is an equality guard, not a cryptographic proof of authenticity.
export function variantSignature(p) {
  const fields = [
    p.product_type, p.slug, p.brand_id, p.sku, p.title, p.model, p.size_display,
    p.manufacture_year || p.tire_year,
    p.load_index || p.tire_load_index, p.speed_rating || p.tire_speed_rating,
    p.rim_diameter, p.rim_width, p.rim_pcd, p.rim_offset, p.rim_center_bore,
    p.rim_finish, p.run_flat, p.season, p.origin,
  ];
  return JSON.stringify(fields.map(v => v == null ? "" : String(v).trim()));
}

// Catalogue vehicle makes used as design labels are not wheel manufacturers.
export function catalogueBrand(product, groupedByStyle = false) {
  const brand = clean(product.brands?.name);
  if (!brand) return undefined;
  if (product.product_type === "rim" && (groupedByStyle ||
      /\b(?:replica|inspired|[\w]+-style)\b/i.test(text(product.title)))) return undefined;
  return brand;
}

export function createIdentifierRecord(product, input) {
  const gtinInput = text(input.gtin), mpnInput = text(input.mpn), brandInput = text(input.brand);
  if (!gtinInput && !mpnInput && !brandInput) return null;
  if (product.product_type !== "tyre" && product.product_type !== "rim")
    throw new Error("Verified identifiers are currently available for tyres and rims only.");
  if (input.confirmed !== true || !clean(input.source) || text(input.source).length > 500)
    throw new Error("Confirm the exact variant and enter a non-confidential manufacturer or supplier source.");
  if (input.unit !== "single" && input.unit !== "set")
    throw new Error("Select the actual sale unit.");
  const gtin = validGtin(gtinInput);
  const mpn = validMpn(mpnInput);
  const brand = clean(brandInput);
  if (gtinInput && !gtin) throw new Error("GTIN must be a valid 8-, 12-, 13- or 14-digit manufacturer-assigned code with a correct check digit.");
  if (mpnInput && (!mpn || mpn === text(product.sku)))
    throw new Error("Enter the manufacturer's exact part number, not the shop SKU or a placeholder.");
  if (brandInput && (!brand || brand.length > 100)) throw new Error("Enter the actual manufacturer brand, or leave it blank.");
  return { verified: true, signature: variantSignature(product), unit: input.unit, source: text(input.source), gtin: gtin ?? null, mpn: mpn ?? null, brand: brand ?? null };
}

export function productIdentifiers(product, {unit = "single", groupedByStyle = false, legacy, legacySignature} = {}) {
  const realBrand = catalogueBrand(product, groupedByStyle);
  const signature = variantSignature(product);
  const record = product.merchant_identifiers;
  const applicable = record?.verified === true && record.signature === signature && record.unit === unit && clean(record.source);
  const old = unit === "single" && legacySignature === signature ? legacy : undefined;
  const manualBrand = applicable ? clean(record.brand) : undefined;
  const brandConflict = manualBrand && realBrand && manualBrand.toLowerCase() !== realBrand.toLowerCase();
  // A conflicting manufacturer name also invalidates identifiers from that record.
  const useManual = applicable && !brandConflict;
  const currentGtin = useManual ? validGtin(record.gtin) : undefined;
  const oldGtin = validGtin(old?.gtin);
  // Conflicting evidence requires review, not arbitrary precedence.
  const gtin = currentGtin && oldGtin && currentGtin !== oldGtin ? undefined : currentGtin || oldGtin;
  const currentMpn = useManual && text(record.mpn) !== text(product.sku) ? validMpn(record.mpn) : undefined;
  const oldMpn = validMpn(old?.mpn);
  const mpn = currentMpn && oldMpn && currentMpn !== oldMpn ? undefined : currentMpn || oldMpn;
  // When a genuine catalogue brand exists, do not silently override it.
  const brand = realBrand || manualBrand;
  const schema = {
    ...(clean(product.sku) ? {sku: text(product.sku)} : {}),
    ...(brand ? {brand: {"@type":"Brand", name:brand}} : {}),
    ...(mpn ? {mpn} : {}),
    ...(gtin ? {["gtin"+gtin.length]:gtin} : {}),
  };
  return {schema, gtin, mpn, brand, stale: !!record && !applicable,
    conflicts: [currentGtin && oldGtin && currentGtin !== oldGtin && "gtin",
      currentMpn && oldMpn && currentMpn !== oldMpn && "mpn",
      brandConflict && "brand"].filter(Boolean)};
}
