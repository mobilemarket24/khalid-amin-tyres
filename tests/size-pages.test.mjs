import test from "node:test";
import assert from "node:assert/strict";
import { reviewedSizes, sizePath, sizeGroup } from "../src/utils/sizePages.ts";
import { getLocalizedRoutes } from "../src/utils/localizedRoutes.ts";
import { branchStock, tyreStock, setSummary, stockLabel } from "../src/utils/tyreStock.ts";
import { normalizeTyreSize, sizeSearchUrl } from "../src/utils/tyreResultsRoute.ts";
import { branchDiscoverySizes } from "../src/utils/branchDiscoverySizes.mjs";

test("One stable URL per reviewed dimension and locale",()=>{
  assert.equal(reviewedSizes.length,134);
  assert.equal(new Set(reviewedSizes).size,reviewedSizes.length);
  for(const s of ["",...reviewedSizes]){
    assert.equal(normalizeTyreSize(s),s);
    assert.equal(getLocalizedRoutes(sizePath(true,s)).en,sizePath(false,s));
    assert.equal(getLocalizedRoutes(sizePath(false,s)).ar,sizePath(true,s));
  }
  assert.equal(sizePath(false,normalizeTyreSize("275/60 ZR20")),"/tyres/size/275-60r20/");
  assert.equal(getLocalizedRoutes("/tyres/size/garbage/"),null);
});

const row=(branch_id,quantity,availability_status="in_stock")=>({branch_id,quantity,availability_status});
const stock=(...rows)=>({product_branch_availability:rows});
test("A set must be available from one branch, never pooled across cities",()=>{
  const both=stock(row("sharjah",2),row("dubai",2));
  const sku={slug:"one",priceVisible:true,price:"199.99"};
  const group=data=>sizeGroup("275/60R20",[sku],new Map([["one",data]])).items[0];
  assert.equal(group(both).set,null);
  const split=group(stock(row("dubai",4),row("sharjah",null)));
  assert.equal(split.stock.dubai,"set");
  assert.equal(split.stock.sharjah,"check");
  assert.equal(split.set,799.96);
  assert.equal(group(stock(row("dubai",0))),undefined);
  for (const bad of [row("dubai",4,"out_of_stock"),row("dubai",-1),row("dubai",1.5)]) {
    assert.equal(branchStock(stock(bad),"dubai"),null);
  }
});

test("Private prices, repeated listings and missing products cannot create a size page for search",()=>{
  const skus=["a","b","c","d"].map((slug,i)=>({slug,price:500-i,brandSlug:slug,priceVisible:true}));
  const data=new Map(skus.slice(0,3).map(p=>[p.slug,stock(row("sharjah",4))]));
  const get=()=>sizeGroup("275/60R20",[...skus,skus[0]],data);
  assert.equal(get().indexable,true);
  assert.deepEqual(get().items.map(p=>p.slug),["c","b","a"]);
  skus[2].brandSlug="b";
  assert.equal(get().indexable,false);
  skus[2].brandSlug="c";
  skus[2].priceVisible=false;
  assert.equal(get().indexable,false);
  assert.equal(get().items.at(-1).set,null);
  assert.equal(get().low,499);
  assert.equal(sizeGroup("275/60R20",[],data).indexable,false);
});

test("Both home pickers prefer listed sizes, preserving brands, fallback and normalized dimensions", () => {
  const pages = new Set(reviewedSizes);
  for (const ar of [false, true]) {
    const root = ar ? "/ar" : "";
    for (const size of pages) {
      assert.equal(sizeSearchUrl(ar, size, pages), sizePath(ar, size));
    }
    assert.equal(sizeSearchUrl(ar, "٢٧٥/٦٠ ZR٢٠", pages), root + "/tyres/size/275-60r20/");
    assert.equal(sizeSearchUrl(ar, "275/60R20", pages, "Davanti"), root + "/tyre-results/?size=275%2F60R20&brand=davanti");
    assert.equal(sizeSearchUrl(ar, "215/55R17", pages), root + "/tyres/size/215-55r17/");
    assert.equal(sizeSearchUrl(ar, "275/60R20", new Set()), root + "/tyre-results/?size=275%2F60R20");
    assert.equal(sizeSearchUrl(ar, "275/60R20.5", pages), "");
  }
});

test("Unknown quantity is not a set, even with an in-stock flag and a public unit price", () => {
  const unknown = tyreStock(stock(row("sharjah",null),row("dubai",null)));
  const mixed = tyreStock(stock(row("sharjah",4),row("dubai",null)));
  const partial = tyreStock(stock(row("sharjah",2),row("dubai",2)));
  for (const ar of [false,true]) {
    const check = ar ? "تحقّق أولاً" : "Check first";
    assert.equal(setSummary(unknown,589,ar,String),check);
    assert.equal(setSummary(partial,589,ar,String),check);
    assert.equal(setSummary(mixed,980,ar,String,"dubai"),check);
    assert.equal(setSummary(mixed,980,ar,String,"sharjah"),"3920");
    assert.equal(setSummary(mixed,980,ar,String),ar ? "3920 · الشارقة فقط" : "3920 · Sharjah only");
    assert.equal(stockLabel(unknown.dubai,ar),ar ? "أكّد الكمية" : "Check quantity");
    assert.equal(stockLabel(partial.dubai,ar),ar ? "أقل من ٤" : "Under 4");
  }
});

test("305/30ZR20 N0 and N1 have a dedicated, stock-aware comparison in both languages", () => {
  const cars = [
    {slug:"michelin-pilot-sport-4-s-n0-305-30zr20-103y-xl-2026",brandSlug:"michelin",model:"Pilot Sport 4 S N0",price:1950},
    {slug:"pirelli-p-zero-n1-305-30zr20-103y-xl-2026",brandSlug:"pirelli",model:"P ZERO N1",price:2050},
  ].map(p=>({...p,priceVisible:true,load:103,speed:"(Y)"}));
  const inventory = new Map(cars.map(p=>[p.slug,stock(row("dubai",4),row("sharjah",4))]));
  const compare=()=>sizeGroup("305/30R20",cars,inventory);
  assert.ok(compare().indexable);
  assert.equal(compare().items[0].rating,"(103Y)");
  assert.deepEqual(compare().items.map(p=>p.set),[7800,8200]);
  assert.equal(sizeSearchUrl(true,"305/30 ZR20",new Set(reviewedSizes)),"/ar/tyres/size/305-30r20/");
  assert.equal(sizeSearchUrl(false,"305/30/20",new Set(reviewedSizes)),"/tyres/size/305-30r20/");
  assert.ok(!sizeGroup("275/60R20",cars,inventory).indexable);
  cars[1].priceVisible = false;
  assert.ok(!compare().indexable);
  cars[1].priceVisible = true;
  cars[1].model = "P ZERO N0";
  assert.ok(!compare().approvedPair);
  cars[1].model = "P ZERO N1";
  inventory.delete(cars[0].slug);
  assert.ok(!compare().indexable);
});

test("295/40R22 has one comparison route per language for all supported size formats",()=>{
  const listed=new Set(reviewedSizes);
  for (const ar of [false,true]) {
    for (const input of ["295/40/22","295/40R22","295 40 22","295/40 R22","٢٩٥/٤٠/٢٢","۲۹۵/۴۰/۲۲"]) {
      assert.equal(sizeSearchUrl(ar,input,listed),(ar?"/ar":"")+"/tyres/size/295-40r22/");
    }
  }
});

import { geometry, serviceRating, tyreMarks, sizePrices } from "../src/utils/sizeSpecs.ts";

test("A single detailed public offer supports a size guide without promising a set",()=>{
  const match={slug:"dx",brandSlug:"davanti",brandName:"Davanti",model:"DX640",title:"Davanti DX640 245/40R20 99Y XL",load:99,speed:"Y",price:259,priceVisible:true};
  const availability=new Map([["dx",stock(row("dubai",null),row("sharjah",1))]]);
  const guide=(change={})=>sizeGroup("245/40R20",[{...match,...change}],availability);
  const page=guide();
  assert.equal(page.indexable,true);
  assert.equal(page.items[0].pair,null);
  assert.equal(page.items[0].set,null);
  assert.match(sizePrices(page.items,false),/DX640 99Y is AED 259 per tyre/);
  assert.equal(guide({speed:""}).indexable,false);
  assert.equal(guide({priceVisible:false}).indexable,false);
  assert.equal(guide({price:0}).indexable,false);
  assert.equal(sizePrices(guide({priceVisible:false}).items,true),"");
});

test("Pairs and four-tyre quotes use one confirmed branch and keep the correct model",()=>{
  const rows=new Map([["a",stock(row("dubai",1),row("sharjah",2))],["b",stock(row("dubai",null),row("sharjah",4))]]);
  const {items}=sizeGroup("225/40R19",["a","b"].map((slug,i)=>({slug,price:199.99+i,priceVisible:true,model:"Model-"+slug})),rows);
  assert.deepEqual(items.map(i=>i.pair),[399.98,401.98]);
  assert.deepEqual(items.map(i=>i.pairStock),[{dubai:false,sharjah:true},{dubai:false,sharjah:true}]);
  assert.deepEqual(items.map(i=>i.set),[null,803.96]);
  assert.match(sizePrices(items,false),/Model-b at AED 803.96 in Sharjah/);
  assert.doesNotMatch(sizePrices(items,true),/دبي/);
});

test("Sidewall guide uses nominal dimensions, preserves special ratings and omits unknown loads",()=>{
  assert.equal(geometry("215/55R17").height,118.25);
  assert.equal(geometry("215/55R17").diameter,668.3);
  for(const size of reviewedSizes)assert.ok(geometry(size).diameter>geometry(size).bead);
  assert.deepEqual(serviceRating(98,"W"),{kg:750,kph:270});
  assert.deepEqual(serviceRating("112","Y"),{kg:1120,kph:300});
  assert.deepEqual(serviceRating("103","(Y)"),{kg:875,kph:"300+"});
  assert.deepEqual(serviceRating("121/118","S"),{kg:undefined,kph:180});
  assert.deepEqual(serviceRating("999","?"),{kg:undefined,kph:undefined});
  assert.deepEqual(tyreMarks("Pilot Sport 4 S 235/35ZR20 N0"),["N0"]);
  assert.deepEqual(tyreMarks("P ZERO PZ4 107Y BMW * — 2025"),["BMW *"]);
  assert.deepEqual(tyreMarks("SCORPION ZERO MO1","SCORPION ZERO MO1"),[]);
});

test("HL sizes use the dedicated route and keep the full load designation on the offer", () => {
  const size = "275/45R22";
  for (const input of ["HL275/45R22","HL 275/45 R22","hl 275/45/22","۲۷۵/۴۵/۲۲","٢٧٥/٤٥/٢٢"]) {
    assert.equal(normalizeTyreSize(input),size);
    for (const ar of [false,true])
      assert.equal(sizeSearchUrl(ar,input,new Set(reviewedSizes)),(ar?"/ar":"")+"/tyres/size/275-45r22/");
  }
  assert.equal(normalizeTyreSize("HL275/45R22.5"),"");
  assert.deepEqual(serviceRating("115","W"),{kg:1215,kph:270});
  const match={slug:"rx",brandSlug:"continental",brandName:"Continental",model:"CrossContact RX",
    title:"Continental CrossContact RX HL 275/45R22 115W XL LR FR M+S",xl:true,price:1800,priceVisible:true,load:"115",speed:"W"};
  const group=sizeGroup(size,[match],new Map([["rx",stock(row("dubai",4),row("sharjah",4))]]));
  assert.ok(group.indexable);
  const [tyre]=group.items;
  assert.deepEqual([tyre.each,tyre.pair,tyre.set,tyre.rating],[1800,3600,7200,"115W"]);
  assert.deepEqual(tyre.stock,{dubai:"set",sharjah:"set"});
});

import { crossContactRx } from "../src/utils/crossContactRx.ts";
test("The Continental LR label belongs to the exact 115W version", () => {
  const slug="continental-crosscontact-rx-hl-275-45r22-115w-xl-lr-2026";
  const variant=crossContactRx(slug,"275/45R22","115","W");
  assert.equal(variant.part,"0359486");
  assert.equal(variant.gtin13,"4019238065053");
  assert.equal(variant.label,"646819");
  assert.equal(crossContactRx(slug,"275/45R22",112,"W"),undefined);
  assert.equal(crossContactRx("other","275/45R22",115,"W"),undefined);
  assert.equal(crossContactRx(slug,"275/45R22",115,"Y"),undefined);
});

test("295/35ZR24 shares one route with 295/35R24 while keeping the full SportContact 6 rating and local stock",()=>{
  const size="295/35R24";
  for (const input of ["295/35ZR24","295/35 ZR 24","295/35R24","295 35 24","295/35/24","٢٩٥/٣٥/٢٤","۲۹۵/۳۵/۲۴"]) {
    for (const ar of [false,true])
      assert.equal(sizeSearchUrl(ar,input,new Set(reviewedSizes)),(ar?"/ar":"")+"/tyres/size/295-35r24/");
  }
  const match={slug:"continental-sportcontact-6-295-35zr24-110y-xl-fr-2026",brandSlug:"continental",
    brandName:"Continental",model:"SportContact 6",title:"Continental SportContact 6 295/35ZR24 (110Y) XL FR",
    xl:true,year:2026,price:2475,priceVisible:true,load:"110",speed:"(Y)"};
  const group=(dubai,sharjah)=>sizeGroup(size,[match],new Map([[match.slug,{
    size_display:"295/35ZR24", ...stock(row("dubai",dubai),row("sharjah",sharjah))
  }]]));
  const both=group(4,4);
  assert.ok(both.indexable);
  const [tyre]=both.items;
  assert.deepEqual([tyre.marking,tyre.rating,tyre.xl,tyre.year],["295/35ZR24","(110Y)",true,2026]);
  assert.deepEqual([tyre.each,tyre.pair,tyre.set],[2475,4950,9900]);
  assert.deepEqual(tyre.stock,{dubai:"set",sharjah:"set"});
  for(const city of ["dubai","sharjah"]) {
    assert.deepEqual(branchDiscoverySizes([both],city),[size]);
    assert.deepEqual(branchDiscoverySizes([group(2,2)],city),[]);
  }
  assert.deepEqual(branchDiscoverySizes([group(4,2)],"sharjah"),[]);
  assert.deepEqual(branchDiscoverySizes([group(4,2)],"dubai"),[size]);
  assert.equal(group(0,0).indexable,false);
});

test("SportContact 7 search keeps ZR and (111Y) on a single 285/40R23 route per language",()=>{
  const size="285/40R23";
  const listed=new Set(reviewedSizes);
  for (const input of ["285/40ZR23","285/40 ZR 23","285/40R23","285 40 23","285/40/23","٢٨٥/٤٠/٢٣","۲۸۵/۴۰/۲۳"]) {
    for (const ar of [false,true])
      assert.equal(sizeSearchUrl(ar,input,listed),(ar?"/ar":"")+"/tyres/size/285-40r23/");
  }
  const match={slug:"continental-sportcontact-7-285-40zr23-111y-xl-fr-2026",brandSlug:"continental",
    brandName:"Continental",model:"SportContact 7",title:"Continental SportContact 7 285/40ZR23 (111Y) XL FR",
    xl:true,year:2026,price:2100,priceVisible:true,load:"111",speed:"(Y)"};
  const group=(dubai,sharjah)=>sizeGroup(size,[match],new Map([[match.slug,{
    size_display:"285/40ZR23", ...stock(row("dubai",dubai),row("sharjah",sharjah))
  }]]));
  const both=group(4,4);
  assert.ok(both.indexable);
  const [tyre]=both.items;
  assert.deepEqual([tyre.marking,tyre.rating,tyre.xl,tyre.year],["285/40ZR23","(111Y)",true,2026]);
  assert.deepEqual(serviceRating(tyre.load,tyre.speed),{kg:1090,kph:"300+"});
  assert.deepEqual([tyre.each,tyre.pair,tyre.set],[2100,4200,8400]);
  assert.deepEqual(tyre.stock,{dubai:"set",sharjah:"set"});
  assert.match(sizePrices(both.items,false),/Four cost AED 8,400 in Dubai and Sharjah/);
  assert.match(sizePrices(both.items,true),/8,400 درهم في دبي والشارقة/);
  const otherSizes=reviewedSizes.filter(s=>s!==size).map(s=>({...both,size:s}));
  assert.equal(group(2,2).items[0].set,null);
  for (const city of ["dubai","sharjah"]) {
    assert.ok(branchDiscoverySizes([...otherSizes,both],city).includes(size));
  }
  assert.deepEqual(branchDiscoverySizes([group(2,4)],"dubai"),[]);
  assert.deepEqual(branchDiscoverySizes([group(2,4)],"sharjah"),[size]);
  assert.equal(group(0,0).indexable,false);
});

test("EcoContact 6 Q MO sizes keep standard load, separate prices and branch stock",()=>{
  const listed=new Set(reviewedSizes);
  for (const ar of [false,true]) {
    for (const input of ["325/35R23","325/35 R 23","325 35 23","325/35/23","٣٢٥/٣٥/٢٣","۳۲۵/۳۵/۲۳"]) {
      assert.equal(sizeSearchUrl(ar,input,listed),(ar?"/ar":"")+"/tyres/size/325-35r23/");
    }
  }
  const ec=(size,load,price)=>({
    slug:"continental-ecocontact-6-q-"+size.replace("/","-").toLowerCase()+"-"+load+"y-mo-contisilent-fr-2026",
    brandSlug:"continental",brandName:"Continental",model:"EcoContact 6 Q",speed:"Y",load,
    title:"Continental EcoContact 6 Q "+size+" "+load+"Y MO ContiSilent FR",year:2026,price,priceVisible:true
  });
  const sport={slug:"continental-sportcontact-7-285-40zr23-111y-xl-fr-2026",brandSlug:"continental",
    brandName:"Continental",model:"SportContact 7",title:"Continental SportContact 7 285/40ZR23 (111Y) XL FR",
    xl:true,year:2026,price:2100,priceVisible:true,load:"111",speed:"(Y)"};
  const slim=ec("285/40R23","107",3250), wide=ec("325/35R23","111",3300);
  const availability=(size_display,dubai=4,sharjah=4)=>({size_display,...stock(row("dubai",dubai),row("sharjah",sharjah))});
  const catalogue=new Map([[sport.slug,availability("285/40ZR23")],[slim.slug,availability("285/40R23")],
    [wide.slug,availability("325/35R23")]]);
  const comparison=()=>sizeGroup("285/40R23",[slim,sport],catalogue);
  const narrow=comparison(), broad=sizeGroup("325/35R23",[wide],catalogue);
  assert.ok(narrow.indexable && broad.indexable);
  assert.deepEqual([narrow.low,narrow.high,narrow.brandCount],[2100,3250,1]);
  assert.deepEqual([...narrow.items,...broad.items].map(p=>[p.marking,p.rating,!!p.xl,p.each,p.pair,p.set]),[
    ["285/40ZR23","(111Y)",true,2100,4200,8400],
    ["285/40R23","107Y",false,3250,6500,13000],
    ["325/35R23","111Y",false,3300,6600,13200],
  ]);
  assert.deepEqual(serviceRating("107","Y"),{kg:975,kph:300});
  assert.deepEqual(serviceRating("111","Y"),{kg:1090,kph:300});
  const groups=reviewedSizes.map(size=>size===narrow.size?narrow:{...broad,size});
  for (const city of ["dubai","sharjah"]) {
    assert.ok(branchDiscoverySizes(groups,city).includes(broad.size));
    assert.ok(branchDiscoverySizes(groups,city).includes(narrow.size));
  }
  catalogue.set(slim.slug,availability("285/40R23",2,2));
  assert.deepEqual(comparison().items.map(p=>p.set),[8400,null]);
});

import { branchSizeQuotes } from "../src/utils/sizePages.ts";
import { urus, urusSingles } from "../src/data/staggeredTyres.ts";

test("HL and ZR 23-inch offers have normalized routes and retain their own marks, prices and ratings",()=>{
  const listed=new Set(reviewedSizes);
  const guides=[];
  for (const [marking,rating,price,kg,digits] of [
    ["HL275/35R23","108Y",2675,1000,"٢٧٥/٣٥/٢٣"],
    ["HL315/30R23","111Y",2990,1090,"٣١٥/٣٠/٢٣"],
    ["285/35ZR23","(107Y)",3300,975,"٢٨٥/٣٥/٢٣"],
    ["325/30ZR23","(109Y)",3800,1030,"٣٢٥/٣٠/٢٣"],
  ]) {
    const size=marking.replace("HL","").replace("ZR","R");
    for (const ar of [false,true]) for(const q of [size,marking,marking.replace("HL","HL "),digits]) {
      assert.equal(sizeSearchUrl(ar,q,listed),sizePath(ar,size));
    }
    const load=rating.match(/\d+/)[0],speed=rating.includes("(")?"(Y)":"Y";
    assert.equal(serviceRating(load,speed).kg,kg);
    const tyre={slug:marking,price,year:2026,brandSlug:"pirelli",brandName:"Pirelli",model:"P ZERO PZ4",
      load,speed,xl:true,priceVisible:true,title:"Pirelli P ZERO PZ4 "+marking+" "+rating};
    const available=qty=>sizeGroup(size,[tyre],new Map([[marking,{size_display:marking,...stock(row("dubai",qty),row("sharjah",4))}]]));
    const both=available(4);
    guides.push(both);
    const [p]=both.items;
    assert.deepEqual([p.marking,p.rating,p.each,p.pair,p.set,p.year],[marking,rating,price,price*2,price*4,2026]);
    assert.deepEqual(branchSizeQuotes(both.items,"dubai","axle").map(o=>[o.qty,o.total]),[[2,price*2]]);
    assert.deepEqual(branchSizeQuotes(available(1).items,"dubai","axle"),[]);
  }
  const groups=reviewedSizes.map(size=>guides.find(g=>g.size===size) || {...guides[0],size});
  for(const city of ["dubai","sharjah"]) {
    const visible=branchDiscoverySizes(groups,city);
    for(const size of ["295/40R22",...guides.map(g=>g.size)]) assert.ok(visible.includes(size));
  }
});

test("2026 axle pairs, 2025 singles and the 2025 Urus kit stay distinct for each branch",()=>{
  for(const [i,{size,load,speed}] of urus.axles.entries()){
    const axle={brandName:"Pirelli",brandSlug:"pirelli",model:"P ZERO PZ4 (L)",title:"P ZERO PZ4 (L)",priceVisible:true,load,speed};
    const old={...axle,slug:urusSingles[i],price:i?3500:3100,year:2025};
    const sale={...axle,slug:"new",price:i?3800:3300,year:2026};
    const kit={...axle,slug:urus.slug,price:null,year:2025,kit:{...urus,total:13200},stock:{dubai:"set",sharjah:null}};
    const inventory=new Map([[old.slug,stock(row("dubai",4),row("sharjah",1))],
      [sale.slug,stock(row("dubai",4),row("sharjah",2))],[kit.slug,{}]]);
    const group=sizeGroup(size,[old,sale,kit],inventory);
    const quotes=city=>branchSizeQuotes(group.items,city,"axle").map(({item,qty,total})=>[item.year,item.slug,qty,total]);
    assert.deepEqual(quotes("dubai"),[[2025,urus.slug,1,13200],[2025,old.slug,2,old.price*2],[2026,"new",2,sale.price*2]]);
    assert.deepEqual(quotes("sharjah"),[[2026,"new",2,sale.price*2]]);
  }
});

test("295/40R22 compares both years of MO1 at the same price and all available sets separately",()=>{
  const tyres=[["vitour",650,2026],["continental",1600,2026],["goodyear",1675,2026],["scorpion-25",1875,2025],["scorpion-26",1875,2026]]
    .map(([slug,price,year])=>({slug,price,year,priceVisible:true}));
  const data=new Map(tyres.map(({slug})=>[slug,stock(row("dubai",4),row("sharjah",slug==="scorpion-25"?2:4))]));
  const group=sizeGroup("295/40R22",tyres,data);
  const all=branchSizeQuotes(group.items,"dubai","all");
  assert.deepEqual(all.map(o=>o.total),[2600,6400,6700,7500,7500]);
  assert.deepEqual(all.slice(-2).map(o=>o.item.year),[2026,2025]);
  assert.ok(all.every(o=>o.qty===4));
  assert.equal(branchSizeQuotes(group.items,"sharjah","all").length,4);
});
