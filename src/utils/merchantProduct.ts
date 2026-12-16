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
