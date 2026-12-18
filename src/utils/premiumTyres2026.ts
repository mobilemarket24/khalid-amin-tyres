// Exact retail variants. The label reference is printed on the tyre and matches
// the EU product information sheet. Prices and stock come from the catalogue.
const articles = [
  {
    slug:"continental-contisportcontact-5-suv-295-40r22-112y-xl-fr-2026",
    sku:"KAT-CT-0315744-26", part:"0315744", gtin13:"4019238310436", label:"2077799",
    fuel:"B", grip:"B", noise:75, noiseClass:"B",
    size:"295/40R22", load:"112", speed:"Y", rating:"112Y", mark:"FR", kg:"1,120",
    axle:"", otherPart:"", nameAr:"كونتيننتال كونتي سبورت كونتاكت 5 SUV",
  },
  {
    slug:"pirelli-scorpion-zero-asimmetrico-mo1-295-40r22-112w-xl-2026",
    sku:"KAT-PIR-31369-26", part:"31369", gtin13:"8019227313697", label:"595888",
    fuel:"B", grip:"B", noise:71, noiseClass:"A",
    size:"295/40R22", load:"112", speed:"W", rating:"112W", mark:"MO1", kg:"1,120",
    axle:"", otherPart:"", nameAr:"بيريللي سكوربيون زيرو أسيمتريكو",
  },
  {
    slug:"pirelli-p-zero-pz4-hl275-35r23-108y-xl-bmw-star-2026",
    sku:"KAT-PIR-39542-26", part:"39542", gtin13:"8019227395426", label:"1069987",
    fuel:"D", grip:"A", noise:71, noiseClass:"B",
    size:"HL275/35R23", load:"108", speed:"Y", rating:"108Y", mark:"(*)", kg:"1,000",
    axle:"front", otherPart:"39543", nameAr:"بيريللي P ZERO PZ4 بي إم دبليو",
  },
  {
    slug:"pirelli-p-zero-pz4-hl315-30r23-111y-xl-bmw-star-2026",
    sku:"KAT-PIR-39543-26", part:"39543", gtin13:"8019227395433", label:"1069988",
    fuel:"D", grip:"A", noise:73, noiseClass:"B",
    size:"HL315/30R23", load:"111", speed:"Y", rating:"111Y", mark:"(*)", kg:"1,090",
    axle:"rear", otherPart:"39542", nameAr:"بيريللي P ZERO PZ4 بي إم دبليو",
  },
  {
    slug:"pirelli-p-zero-pz4-285-35zr23-107y-xl-l-2026",
    sku:"KAT-PIR-30569-26", part:"30569", gtin13:"8019227305692", label:"595796",
    fuel:"D", grip:"B", noise:69, noiseClass:"A",
    size:"285/35ZR23", load:"107", speed:"(Y)", rating:"(107Y)", mark:"(L)", kg:"975",
    axle:"front", otherPart:"30570", nameAr:"بيريللي P ZERO PZ4 أوروس",
  },
  {
    slug:"pirelli-p-zero-pz4-325-30zr23-109y-xl-l-2026",
    sku:"KAT-PIR-30570-26", part:"30570", gtin13:"8019227305708", label:"595797",
    fuel:"D", grip:"B", noise:70, noiseClass:"A",
    size:"325/30ZR23", load:"109", speed:"(Y)", rating:"(109Y)", mark:"(L)", kg:"1,030",
    axle:"rear", otherPart:"30569", nameAr:"بيريللي P ZERO PZ4 أوروس",
  },
] as const;

export function premiumTyre(slug:string, size:string, load:unknown, speed:unknown) {
  const item = articles.find(v=>v.slug===slug && v.size===size && v.load===String(load) && v.speed===speed);
  if (!item) return;
  return {
    ...item,
    mpn:item.mark==="FR" ? item.part : item.part+"00",
    marking:[item.size,item.rating,"XL",item.mark].join(" "),
    source:"https://eprel.ec.europa.eu/fiches/tyres/Fiche_"+item.label+"_EN.pdf",
    other:item.otherPart ? articles.find(v=>v.part===item.otherPart) : undefined,
  };
}

