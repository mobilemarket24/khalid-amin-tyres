import type { APIRoute } from "astro";
import sharp from "sharp";
import { getProductDetailPaths } from "../../lib/productDetailPaths";

// Generate only the cards explicitly selected as catalogue images. The side
// view illustrates tyre proportions without claiming a particular tread design.
export async function getStaticPaths() {
  const paths = await getProductDetailPaths();
  return paths.flatMap(({ params, props: { product: p } }) => {
    const uri = "/tyre-cards/" + params.slug + ".webp";
    if (p.product_type !== "tyre" || !p.product_images?.some((img: {image_url: string}) => img.image_url === uri)) return [];
    return [{ params: {slug: params.slug}, props: {
      brand: p.brands?.name, model: p.model, size: p.size_display, year: p.manufacture_year,
      service: p.speed_rating === "(Y)" && p.load_index && /\bXL\b/.test(p.title) ? `(${p.load_index}Y) XL` : [p.load_index, p.speed_rating].join(""), rim: p.tire_rim_diameter,
      width: p.tire_width, profile: p.tire_profile
    }}];
  });
}

function xml(value: unknown) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export const GET: APIRoute = async ({ props }) => {
  const { brand, model, size, year, service, rim, width, profile } = props;
  const outer = 186, diameter = 25.4 * rim;
  const inner = Math.round(outer * diameter / (diameter + 2 * width * profile / 100)) || 120;
  const modelFont = Math.min(56, Math.floor(1190 / Math.max(1, String(model).length)));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="960" viewBox="0 0 960 960">
    <defs>
      <linearGradient id="bg" x2="1" y2="1"><stop stop-color="#172335"/><stop offset="1" stop-color="#080d15"/></linearGradient>
      <linearGradient id="ring" x2=".8" y2=".8"><stop stop-color="#44536a"/><stop offset="1" stop-color="#192435"/></linearGradient>
    </defs>
    <rect width="960" height="960" fill="url(#bg)"/>
    <g font-family="DejaVu Sans, sans-serif" font-weight="bold" fill="#fff" text-anchor="middle">
      <text x="480" y="104" font-size="62" fill="#ffcc4d">${xml(String(brand).toUpperCase())}</text>
      <text x="480" y="178" font-size="${modelFont}">${xml(model)}</text>
      <g transform="translate(480 438)">
        <circle r="208" stroke="#536078" stroke-dasharray="2 12" stroke-width="6" fill="none"/>
        <circle r="186" fill="url(#ring)" stroke="#8994a3" stroke-width="2"/>
        <circle r="173" stroke="#9fa7b4" stroke-width="2" fill="none"/>
        <circle r="${inner}" fill="#0c1623" stroke="#ffcc4d" stroke-width="5"/>
        <path d="M-${inner} 0H${inner}" stroke="#ffcc4d" stroke-width="3"/>
        <path d="M-${inner} 0l20 -10v20z M${inner} 0l-20 -10v20z" fill="#ffcc4d"/>
        <text y="-24" font-size="44">${xml(rim)}″</text>
        <text y="45" font-size="24" fill="#b6c3d3">RIM</text>
      </g>
      <text x="480" y="778" font-size="122">${xml(size)}</text>
      <rect x="85" y="827" width="790" height="4" fill="#ffcc4d"/>
      <text x="85" y="905" font-size="48" text-anchor="start">${xml(service)}</text>
      <text x="875" y="905" font-size="48" text-anchor="end">${xml(year)}</text>
      <text x="480" y="898" font-size="21" fill="#b8c6d8">KHALID AMIN TYRES</text>
    </g>
  </svg>`;
  const data = await sharp(Buffer.from(svg)).webp({quality: 91}).toBuffer();
  return new Response(new Uint8Array(data), {headers: {"Content-Type": "image/webp"}});
};
