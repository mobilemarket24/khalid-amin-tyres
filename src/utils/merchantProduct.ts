import type { BranchKey } from "../data/business";
import type { TyreStock } from "./tyreStock";

// Availability and sales locations must refer to the same sellable unit.
// A set must be available at one branch; never combine branch quantities.
export function merchantStock(
  branches: readonly { id: BranchKey; status: string }[],
  stock: TyreStock | null,
  requiresSet: boolean,
) {
  const confirmed = stock ? branches.filter(({ id }) =>
    stock[id] === "set" || (!requiresSet && stock[id] === "limited")
  ) : [];
  // Other product types have no quantity-based order model.
  const eligible = stock ? confirmed : branches;
  const availability = eligible.some(b => b.status === "in_stock") ? "InStock"
    : eligible.some(b => b.status === "limited") ? "LimitedAvailability"
    : branches.length > 0 && branches.every(b => b.status === "out_of_stock") ? "OutOfStock"
    : undefined;
  return { availability, locations: confirmed.map(b => b.id) };
}

// The Google taxonomy is shared across the English and Arabic product URLs.
export function merchantCategory(kind: string) {
  const codeValue = kind === "tyre" ? "6093" : kind === "rim" ? "6090" : undefined;
  if (!codeValue) return undefined;
  return {
    "@type": "CategoryCode",
    inCodeSet: "https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt",
    codeValue,
  };
}

export function merchantOffer(
  canonical: string, sellerId: string, visiblePrice: number | undefined,
  setOfFourRims: boolean, availability?: string | null,
) {
  if (!visiblePrice || !Number.isFinite(visiblePrice) || visiblePrice <= 0) return undefined;
  return {
    "@type": "Offer",
    url: canonical,
    priceCurrency: "AED",
    price: setOfFourRims ? Math.round(visiblePrice * 400) / 100 : visiblePrice,
    availability: availability ? "https://schema.org/" + availability : undefined,
    seller: { "@id": sellerId },
  };
}
