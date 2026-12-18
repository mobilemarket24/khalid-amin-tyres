// The MO ContiSilent references are standard load. Match the whole service
// description so a similarly sized XL or ZR tyre cannot inherit this data.
const articles = [
  {
    slug:"continental-ecocontact-6-q-285-40r23-107y-mo-contisilent-fr-2026",
    part:"0313469", gtin13:"4019238089547", label:"1140023",
    size:"285/40R23", load:"107", rim:"9.5–11", kg:"975",
  },
  {
    slug:"continental-ecocontact-6-q-325-35r23-111y-mo-contisilent-fr-2026",
    part:"0313496", gtin13:"4019238089462", label:"1138503",
    size:"325/35R23", load:"111", rim:"11–13", kg:"1,090",
  },
] as const;

export function ecoContact6Q(slug:string, size:string, load:unknown, speed:unknown) {
  if (speed !== "Y") return;
  const item = articles.find(v=>v.slug===slug && v.size===size && v.load===String(load));
  if (!item) return;
  return {
    ...item,
    sku: "KAT-CT-"+item.part+"-26",
    grip:"A", fuel:"B", noise:72, noiseClass:"B",
    marking:item.size+" "+item.load+"Y MO ContiSilent FR",
    source:"https://eprel.ec.europa.eu/fiches/tyres/Fiche_"+item.label+"_EN.pdf",
    guide:"https://www.continental-tires.com/content/dam/conti-tires-cms/continental/market-content/ca/download-pdfs/product-guide/Continental%20Tire%202025-TireGuide_DIGITAL.pdf.coredownload.pdf#page=69",
    other: articles[item===articles[0] ? 1 : 0],
  };
}
