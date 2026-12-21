// Derive staff suggestions only from the same public, per-tyre listings used
// by the size directory. Never serialize wholesale fields, exact counts or kits.
export function publicSharjahRows(groups) {
  const rows = [];
  for (const {size,items} of groups) {
    if (!/^\d{3}\/\d{2}R\d{2}$/.test(size)) continue;
    for (const p of items) {
      if (p.kit || p.priceVisible !== true || !Number.isFinite(p.each) || p.each <= 0 ||
          !["set","check","limited"].includes(p.stock?.sharjah) || typeof p.slug !== "string" || !/^[a-z0-9-]+$/.test(p.slug)) continue;
      const fils = Math.round(p.each * 100);
      if (!Number.isSafeInteger(fils * 4) || fils < 1) continue;
      const title = p.model && p.brandName ? [p.brandName,p.model].join(" ") : p.title;
      if (typeof title !== "string" || !title.trim()) continue;
      rows.push({size,title,slug:p.slug,rating:p.rating || "",year:p.year ?? null,fils,
        setListed:p.stock.sharjah === "set",pairListed:p.pairStock?.sharjah === true});
    }
  }
  return rows;
}

export function optionsFor(rows, result) {
  if (!result?.draft || result.intent !== "tyre" || !result.size || result.mode === "manual") return [];
  const qty = result.quantity;
  return rows.filter(row => row.size === result.size).map(row => {
    const canCalculate = qty === 1 || (qty === 2 && row.pairListed) || (qty === 4 && row.setListed);
    return { ...row, totalFils: canCalculate ? qty * row.fils : null };
  }).sort((a,b) => a.fils-b.fils || (b.year??0)-(a.year??0));
}
