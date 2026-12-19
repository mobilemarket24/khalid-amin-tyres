// Inspect the rendered HTML, independently of the function that writes the copy.
const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
const clean = value => String(value ?? '').replace(/[\u061c\u200e\u200f\u2066-\u2069]/gu, '')
  .replace(/\s+/gu, ' ').trim();
const decode = value => clean((value ?? '').replace(/&(amp|quot|apos|lt|gt|nbsp|#\d+|#x[\da-f]+);/gi, (_, key) => {
  if (key[0] !== '#') return entities[key.toLowerCase()];
  const code = key[1].toLowerCase() === 'x' ? parseInt(key.slice(2), 16) : Number(key.slice(1));
  return code <= 0x10ffff ? String.fromCodePoint(code) : '\ufffd';
}));

function attrs(tag) {
  return Object.fromEntries([...tag.matchAll(/\s+([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+))/g)]
    .map(([, key, a, b, c]) => [key.toLowerCase(), decode(a ?? b ?? c)]));
}

function prices(text, ar) {
  const pattern = ar ? /(\d[\d,]*(?:\.\d+)?)\s*درهم/g : /\bAED\s*(\d[\d,]*(?:\.\d+)?)/gi;
  return [...text.matchAll(pattern)].map(([, n]) => Number(n.replaceAll(',', '')));
}

// Use a fresh checker for each build so equal EN/AR model names remain legal.
export function createTyreSearchCheck() {
  const titles = new Map();
  return (path, html, errors) => {
    if (!/^\/(?:ar\/)?products\/[^/]+\/$/.test(path) || !html.includes('data-tyre-search')) return;
    const marker = html.match(/<[a-z][\w:-]*\b[^>]*\sdata-tyre-search(?=[\s=>])[^>]*>/i);
    if (!marker) return;
    const unit = attrs(marker[0])['data-tyre-search'];
    const ar = path.startsWith('/ar/');
    const issue = reason => errors.push(path + ' ' + reason);
    const head = html.split(/<\/head>/i, 1)[0].replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
    const [title, extra] = [...head.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)].map(m => decode(m[1]));
    if (!title || extra !== undefined) issue('expected one nonempty tyre title');
    else {
      const key = (ar ? 'ar ' : 'en ') + title.toLowerCase();
      const previous = titles.get(key);
      if (previous && previous !== path) issue('duplicate tyre title shared with ' + previous);
      titles.set(key, path);
    }
    const descriptions = [...head.matchAll(/<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)]
      .map(m => attrs(m[0])).filter(m => m.name === 'description');
    const description = descriptions[0]?.content;
    if (!description || descriptions.length !== 1) return issue('expected one nonempty tyre description');
    let product;
    for (const [, tag, body] of html.matchAll(/(<script\b[^>]*>)([\s\S]*?)<\/script>/gi)) {
      if (attrs(tag).type !== 'application/ld+json') continue;
      let data;
      try { data = JSON.parse(body); } catch { return issue('invalid JSON-LD'); }
      product = [data?.['@graph'] ?? data].flat().find(node => node?.['@type'] === 'Product');
      if (product) break;
    }
    if (!product) return issue('missing Product JSON-LD');
    if (clean(product.description) !== description) issue('meta and Product descriptions disagree');
    const offer = product.offers;
    if (!offer) {
      if (/\bAED\b|درهم|د\.إ/i.test([title, description].join(' '))) issue('price shown without a public offer');
      return;
    }
    // The Offer already represents the sale unit. Never multiply a kit by four.
    const price = Number(offer.price);
    const amounts = prices(description, ar);
    if (offer.priceCurrency !== 'AED' || !Number.isFinite(price) || price <= 0 ||
        amounts.length !== 1 || amounts[0] !== price || prices(title || '', ar).some(n => n !== price)) {
      issue('tyre price does not match the AED offer');
    }
    if (!['kit', 'single'].includes(unit) ||
        (unit === 'kit' && /per tyre|للإطار الواحد|لكل إطار/i.test(description)) ||
        (unit === 'single' && /per set|للطقم/i.test(description))) issue('incorrect tyre sale unit');
  };
}
