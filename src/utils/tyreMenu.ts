const featuredSlugs = [
  'michelin', 'pirelli', 'continental', 'bridgestone', 'dunlop',
  'yokohama', 'goodyear', 'hankook', 'bfgoodrich', 'toyo',
];

export function orderTyreBrands<T extends { slug: string; name: string }>(brands: T[], mobile: boolean) {
  const bySlug = new Map(brands.map(brand => [brand.slug, brand]));
  const priority = mobile ? [...featuredSlugs, 'davanti', 'falken'] : featuredSlugs;
  const featured: T[] = [];
  for (const key of priority) {
    const brand = bySlug.get(key);
    if (brand) featured.push(brand);
    bySlug.delete(key);
  }
  const other = [...bySlug.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return { featured, other };
}

export function normalizeBrand(text: string) {
  return text.normalize('NFKC').toLowerCase()
    .replace(/[إأآ]/g, 'ا').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک')
    .replace(/[\s\u064B-\u065Fـ.\u200c-]/g, '');
}
