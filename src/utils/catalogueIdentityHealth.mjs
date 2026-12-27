import { productIdentifiers, variantSignature, validGtin, createIdentifierRecord } from "./productIdentifiers.mjs";

// The common resolver for storefront schema and admin health. Candidates are
// evidence leads only, never an input to the publishable schema automatically.
export const rimSetSlugs = new Set([
  "titania-tba-pm2-17x9-5-5x127-et-38",
  "7seven-1742-17x9-5x127-et0-matte-black",
  "titania-ff2131-u4b-17x9-5x127-et-12",
  "method-1056-silver-17x8-5-5x127-et0",
  "titania-5643-xtreme-17x9-6x135-et0",
  "titania-5643-pm2-nut-17x8-5-6x135-et0",
  "silver-1063-17x8-5-6x139-7-et0",
]);
export function catalogueSaleUnit(product, hasAxleSet = false) {
  return (product.product_type === "tyre" && hasAxleSet) ||
    (product.product_type === "rim" && rimSetSlugs.has(product.slug)) ? "set" : "single";
}
export function assessIdentity(product, {unit="single", groupedByStyle=false, references={}, signatures={}, candidates={}} = {}) {
  const signature = variantSignature(product);
  const registered = signatures[product.slug] === signature && unit === "single";
  const legacy = registered ? references[product.slug] : undefined;
  const result = productIdentifiers(product,{unit,groupedByStyle,legacy,legacySignature:signatures[product.slug]});
  const lead = registered && candidates[product.slug];
  const pending = lead && !result.gtin && lead.mpn === result.mpn && validGtin(lead.gtin) ? lead : null;
  return {
    ...result, pending, unit, legacySource: legacy?.source || "",
    needsBrand: !result.brand, needsGtin: !result.gtin,
    needsMpn: !result.mpn, needsSku: !result.schema.sku,
    state: (result.conflicts.length || result.stale) ? "review" : !result.brand ? "brand" : pending ? "pending" : result.gtin ? "gtin" : result.mpn ? "mpn" : "missing",
  };
}
export function summarizeHealth(entries) {
  return entries.reduce((s,{product,identity:i})=>{
    s.total++; s[product.product_type==="rim"?"rims":"tyres"]++;
    s.brand+=Number(!!i.brand);s.gtin+=Number(!!i.gtin);s.mpn+=Number(!!i.mpn);s.sku+=Number(!!i.schema.sku);
    s.pending+=Number(!!i.pending);s.neither+=Number(!i.gtin&&!i.mpn);
    s.sets+=Number(i.unit==="set");s.review+=Number(i.conflicts.length>0||i.stale);
    return s;
  },{total:0,tyres:0,rims:0,brand:0,gtin:0,mpn:0,sku:0,pending:0,neither:0,sets:0,review:0});
}
// The dedicated editor calculates the sale unit from the catalogue; callers
// cannot accidentally assign the identifier of an individual item to a kit.
export function prepareIdentityChange(product, input, options) {
  const current = assessIdentity(product,options);
  const record = createIdentifierRecord(product,{...input,unit:current.unit});
  const next = assessIdentity({...product,merchant_identifiers:record},options);
  if (next.conflicts.length) throw new Error("The evidence conflicts with the existing manufacturer identity. Review the source; nothing was saved.");
  if (record?.gtin && next.gtin !== record.gtin) throw new Error("The barcode cannot be emitted for this exact product. Check the variant and source.");
  return {record, next};
}
