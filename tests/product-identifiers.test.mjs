import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { validGtin, validMpn, productIdentifiers, createIdentifierRecord, variantSignature } from "../src/utils/productIdentifiers.mjs";
import { identifierFromForm, needsIdentifierUpdate } from "../src/utils/merchantIdentifierAdmin.mjs";

const realGtin = "4019238007763"; // Existing SportContact 6 reference, not generated.
const realMPN = "0358706";
const tyre = {
  product_type:"tyre", slug:"continental-sportcontact-6-295-35zr24-110y-xl-fr-2026",
  title:"Continental SportContact 6 295/35ZR24 (110Y) XL FR",
  model:"SportContact 6",size_display:"295/35ZR24",load_index:"110",speed_rating:"(Y)",
  sku:"KAT-CT-0358706-26",brands:{name:"Continental"},manufacture_year:2026
};
const evidence = {gtin:realGtin,mpn:realMPN,brand:"",source:"https://eprel.ec.europa.eu/fiches/tyres/Fiche_481428_EN.pdf",unit:"single",confirmed:true};
const withRecord = (p=tyre, input=evidence) => ({...p,merchant_identifiers:createIdentifierRecord(p,input)});
const read = path=>fs.readFileSync(new URL(path,import.meta.url),"utf8");
const candidates=JSON.parse(read("../src/data/reviewedGtinCandidates.json"));
const signatures=JSON.parse(read("../src/data/legacyIdentifierSignatures.json"));

test("GTIN checksum and text-only length, no numeric coercion or fake placeholder", ()=>{
  assert.equal(validGtin(realGtin),realGtin);
  for(const v of [undefined, null, Number(realGtin), "", "unknown", "0000000000000", realGtin.slice(0,-1)+"0", "123", "  ABC  "])
    assert.equal(validGtin(v),undefined);
  assert.equal(validMpn(realMPN),realMPN);
  assert.equal(validMpn(tyre.sku),undefined);
});
test("unknown identifiers remain absent; real brand and SKU remain separate", ()=>{
  assert.deepEqual(productIdentifiers(tyre).schema,{sku:tyre.sku,brand:{"@type":"Brand",name:"Continental"}});
  assert.deepEqual(productIdentifiers({product_type:"rim",title:"Silver rims",sku:"1063"}).schema,{sku:"1063"});
});
test("same verified source emits same identifiers in EN and AR", ()=>{
  const p=withRecord();
  const en=productIdentifiers({...p,lang:"en"}).schema;
  const ar=productIdentifiers({...p,lang:"ar"}).schema;
  assert.deepEqual(en,ar);
  assert.equal(en.gtin13,realGtin);
  assert.equal(en.mpn,realMPN);
  assert.equal(en.brand.name,"Continental");
});
test("no automatic inheritance across wheels, sets, different OE markings, load, SKU or DOT", ()=>{
  const p=withRecord();
  for(const changed of [
    {load_index:"111"},{speed_rating:"Y"},{title:tyre.title+" MO1"},{sku:"different"},
    {manufacture_year:2025},{size_display:"305/35ZR24"},{brand_id:"new"},{rim_finish:"Matte Black"}
  ]){
    const r=productIdentifiers({...p,...changed});
    assert.equal(r.gtin,undefined);
    assert.equal(r.mpn,undefined);
    assert.equal(r.stale,true);
  }
  assert.equal(productIdentifiers(p,{unit:"set"}).gtin,undefined);
  assert.equal(productIdentifiers(tyre,{unit:"set",legacy:evidence,legacySignature:variantSignature(tyre)}).mpn,undefined);
});
test("price, stock and translated copy cannot invalidate verified identity", ()=>{
  const p=withRecord();
  const changed={...p,price:3000,price_aed:3000,price_visible:false,product_branch_availability:[],description:"Arabic or English copy"};
  assert.equal(productIdentifiers(changed).gtin,realGtin);
  assert.equal(needsIdentifierUpdate(p,changed,new Set(["price"])),false);
});
test("future products: source and affirmative verification required, preserve leading zeros", ()=>{
  const future={...tyre,slug:"new-catalogue-entry"};
  const actual=withRecord(future);
  assert.equal(productIdentifiers(actual).schema.mpn,realMPN);
  assert.equal(productIdentifiers(actual).schema.gtin13,realGtin);
  assert.throws(()=>createIdentifierRecord(future,{...evidence,confirmed:false}),/Confirm/);
  assert.throws(()=>createIdentifierRecord(future,{...evidence,source:""}),/Confirm/);
  assert.throws(()=>createIdentifierRecord(future,{...evidence,mpn:future.sku}),/manufacturer/);
  assert.equal(createIdentifierRecord(future,{gtin:"",mpn:"",brand:""}),null);
  assert.equal(productIdentifiers({...future,merchant_identifiers:{...actual.merchant_identifiers,verified:false}}).gtin,undefined);
});
test("vehicle style is never the wheel manufacturer; real known rim brand remains", ()=>{
  const rim={product_type:"rim",title:"GMC-Style 24×10 wheel",brands:{name:"GMC"},slug:"wheel"};
  assert.equal(productIdentifiers(rim,{groupedByStyle:true}).brand,undefined);
  assert.equal(productIdentifiers(rim).brand,undefined);
  assert.equal(productIdentifiers({...rim,title:"Titania 17-inch wheel",brands:{name:"Titania"}},{unit:"set"}).brand,"Titania");
});
test("unresolved legacy refs or conflicting GTIN/MPN are suppressed rather than guessed", ()=>{
  assert.equal(productIdentifiers(tyre,{legacy:evidence}).gtin,undefined);
  const checked=productIdentifiers(tyre,{legacy:evidence,legacySignature:variantSignature(tyre)});
  assert.equal(checked.gtin,realGtin);
  // Both codes below already occur on real, different products in the catalogue.
  const conflict=productIdentifiers(withRecord(),{legacy:{gtin:candidates["michelin-pilot-sport-4-s-n0-305-30zr20-103y-xl-2026"].gtin,mpn:"077027"},legacySignature:variantSignature(tyre)});
  assert.equal(conflict.gtin,undefined);
  assert.equal(conflict.mpn,undefined);
  assert.deepEqual(conflict.conflicts,["gtin","mpn"]);
  const wrongBrand=productIdentifiers(withRecord(tyre,{...evidence,brand:"Michelin"}));
  assert.equal(wrongBrand.brand,"Continental");
  assert.equal(wrongBrand.gtin,undefined);
  assert.equal(wrongBrand.mpn,undefined);
  assert.deepEqual(wrongBrand.conflicts,["brand"]);
});
test("all four newly researched GTIN candidates have exact catalogue guards and multiple documentary sources", ()=>{
  assert.equal(Object.keys(candidates).length,4);
  assert.equal(Object.keys(signatures).length,15);
  for(const [slug,row] of Object.entries(candidates)){
    assert.equal(validGtin(row.gtin),row.gtin);
    assert.ok(row.mpn && row.sources.length>=3 && signatures[slug]);
  }
});
test("new/edit admin forms preserve data on an unrelated edit, require fresh confirmation after identity change", ()=>{
  const p=withRecord();
  assert.equal(needsIdentifierUpdate(p,{...p,title:"different"},new Set(["title"])),true);
  assert.equal(needsIdentifierUpdate(p,p,new Set(["verifiedGtin"])),true);
  assert.equal(needsIdentifierUpdate(p,p,new Set(["description"])),false);
  const fields={verifiedGtin:realGtin,verifiedMpn:realMPN,verifiedManufacturer:"",verifiedUnit:"single",verifiedSource:evidence.source,verifiedConfirmation:"yes"};
  assert.equal(identifierFromForm(tyre,id=>fields[id]).gtin,realGtin);
});
test("both locale routes use shared schema, source evidence and visible identifier rows; admin wiring is present", ()=>{
  const component=read("../src/components/ProductDetail.astro");
  for(const [route,lang] of [["../src/pages/products/[slug].astro","en"],["../src/pages/ar/products/[slug].astro","ar"]]){
    const s=read(route);
    assert.match(s,/ProductDetail/);
    assert.ok(s.includes('lang="'+lang+'"'));
  }
  assert.match(component,/\.\.\.identifiers\.schema/);
  assert.match(component,/assessIdentity\(product/);
  assert.match(component,/signatures: legacyIdentifierSignatures/);
  assert.match(component,/unit: bundle \|\| isFourRimSet \? "set" : "single"/);
  assert.match(component,/visibleReferenceSpecs\.map/);
  assert.doesNotMatch(component,/gtin13: labelled\.gtin13/);
  assert.match(component,/merchantOffer\(canonical/);
  assert.match(component,/availableAtOrFrom:pointsOfSale/);
  for(const route of ["../src/pages/admin/products/new.astro","../src/pages/admin/products/edit.astro"]){
    const s=read(route);
    assert.match(s,/<MerchantIdentifiersFields \/>/);
    assert.match(s,/identifierFromForm/);
  }
  assert.match(read("../src/pages/admin/products/edit.astro"),/!priceOnly && needsIdentifierUpdate/);
});

test("identifier-only edits use the loaded variant and skip all commercial and media updates", () => {
  const edit = read("../src/pages/admin/products/edit.astro");
  const isolated = edit.slice(edit.indexOf("const changed = changedFields()"),edit.indexOf("const priceFields = productPriceFields"));
  assert.ok(isolated.includes("changed.size > 0 && [...changed].every(id => identifierFieldIds.includes(id))"));
  assert.ok(isolated.includes("identifierFromForm(loadedProduct, inputValue, unit)"));
  assert.match(isolated,/await saveProductPatch\(\{ merchant_identifiers: record \}\);\s+finishSaving\(\);\s+return;/);
  assert.doesNotMatch(isolated,/productPayload|saveBranchAvailability|productPriceFields|uploadReplacementImage/);
  assert.ok(edit.includes('.eq("updated_at", loadedProduct.updated_at)'));
});
