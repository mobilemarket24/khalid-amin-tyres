import { createIdentifierRecord, variantSignature } from "./productIdentifiers.mjs";
export const identifierFieldIds = ["verifiedGtin","verifiedMpn","verifiedManufacturer","verifiedUnit","verifiedSource","verifiedConfirmation"];
export function identifierFormValues(product) {
  const r = product?.merchant_identifiers;
  return {
    verifiedGtin: r?.gtin || "", verifiedMpn: r?.mpn || "",
    verifiedManufacturer: r?.brand || "", verifiedUnit: r?.unit === "set" ? "set" : "single",
    verifiedSource: r?.source || "", verifiedConfirmation: "no",
  };
}
export function identifierFromForm(product, read, expectedUnit) {
  if (expectedUnit && (read("verifiedGtin") || read("verifiedMpn") || read("verifiedManufacturer")) && read("verifiedUnit") !== expectedUnit)
    throw new Error("Select the catalogue’s exact sale unit before saving manufacturer identifiers.");
  return createIdentifierRecord(product, {
    gtin: read("verifiedGtin"), mpn: read("verifiedMpn"),
    brand: read("verifiedManufacturer"), unit: read("verifiedUnit"),
    source: read("verifiedSource"), confirmed: read("verifiedConfirmation") === "yes",
  });
}
export function needsIdentifierUpdate(previous, next, changed) {
  return identifierFieldIds.some(id => changed.has(id)) ||
    (!!previous?.merchant_identifiers && variantSignature(previous) !== variantSignature(next));
}
