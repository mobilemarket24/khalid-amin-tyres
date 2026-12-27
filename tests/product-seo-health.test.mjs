import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { assessIdentity, summarizeHealth, prepareIdentityChange, catalogueSaleUnit } from "../src/utils/catalogueIdentityHealth.mjs";
import { variantSignature } from "../src/utils/productIdentifiers.mjs";
import { identifierFromForm } from "../src/utils/merchantIdentifierAdmin.mjs";
import { axleSet } from "../src/data/staggeredTyres.ts";
const read=path=>fs.readFileSync(new URL(path,import.meta.url),"utf8");
const refs=JSON.parse(read("../src/data/legacyIdentifierReferences.json")),signatures=JSON.parse(read("../src/data/legacyIdentifierSignatures.json")),candidates=JSON.parse(read("../src/data/reviewedGtinCandidates.json"));
const slug="goodyear-eagle-f1-asymmetric-suv-mo1-295-40r22-112w-xl-2026";
const vals=JSON.parse(signatures[slug]);
const fields=["product_type","slug","brand_id","sku","title","model","size_display","manufacture_year","load_index","speed_rating","rim_diameter","rim_width","rim_pcd","rim_offset","rim_center_bore","rim_finish","run_flat","season","origin"];
const tyre={...Object.fromEntries(fields.map((k,i)=>[k,vals[i]])),brands:{name:"Goodyear"}};
const ctx={references:refs,signatures,candidates,unit:"single"};
const candidate=candidates[slug];
const input={gtin:candidate.gtin,mpn:candidate.mpn,brand:"Goodyear",source:candidate.sources[1],confirmed:true};
test("candidate remains excluded from schema until explicitly confirmed",()=>{
  const i=assessIdentity(tyre,ctx);
  assert.equal(i.state,"pending");assert.equal(i.pending.gtin,candidate.gtin);assert.equal(i.gtin,undefined);assert.equal(i.schema.gtin13,undefined);
  assert.equal(i.mpn,"543478");assert.equal(variantSignature(tyre),signatures[slug]);
  assert.throws(()=>prepareIdentityChange(tyre,{...input,confirmed:false},ctx));
  const {record,next}=prepareIdentityChange(tyre,input,ctx);
  assert.equal(record.verified,true);assert.equal(next.schema.gtin13,candidate.gtin);assert.equal(next.pending,null);
  assert.equal(tyre.merchant_identifiers,undefined);
});
test("stale candidate and legacy fields cannot bleed to a changed variant",()=>{
  const i=assessIdentity({...tyre,size_display:"OTHER"},ctx);
  assert.equal(i.pending,null);assert.equal(i.gtin,undefined);assert.equal(i.mpn,undefined);
});
test("exact sale unit is enforced for old and future product records",()=>{
  assert.equal(catalogueSaleUnit({product_type:"rim",slug:"method-1056-silver-17x8-5-5x127-et0"}),"set");
  const k={product_type:"tyre",slug:"pirelli-p-zero-pz4-l-lamborghini-urus-23-inch-set-2026"};
  assert.equal(catalogueSaleUnit(k,Boolean(axleSet(k.slug))),"set");
  const i=assessIdentity(tyre,{...ctx,unit:"set"});assert.equal(i.pending,null);assert.equal(i.gtin,undefined);
  const form={verifiedGtin:candidate.gtin,verifiedMpn:candidate.mpn,verifiedManufacturer:"Goodyear",verifiedUnit:"single",verifiedSource:input.source,verifiedConfirmation:"yes"};
  assert.throws(()=>identifierFromForm(tyre,id=>form[id],"set"),/sale unit/);
});
test("identity-only update never changes the supplied price, stock or route",()=>{
 const p={...tyre,price:1675,product_branch_availability:[{branch_id:"sharjah",quantity:4},{branch_id:"dubai",quantity:4}]};
 const next=prepareIdentityChange(p,input,ctx);
 assert.equal(p.price,1675);assert.equal(p.product_branch_availability[0].quantity,4);assert.deepEqual(Object.keys(next).sort(),["next","record"]);assert.equal(p.slug,slug);
 assert.deepEqual(assessIdentity({...p,lang:"ar",merchant_identifiers:next.record},ctx).schema,assessIdentity({...p,lang:"en",merchant_identifiers:next.record},ctx).schema);
});
test("summary counts missing identity once per product, not per locale",()=>{
 const a=assessIdentity(tyre,ctx),r={product_type:"rim",slug:"wheel",title:"GMC-Style wheel",brands:{name:"GMC"}};
 const b=assessIdentity(r,{unit:"single",groupedByStyle:true});
 const s=summarizeHealth([{product:tyre,identity:a},{product:r,identity:b}]);
 assert.equal(s.total,2);assert.equal(s.brand,1);assert.equal(s.pending,1);assert.equal(s.neither,1);assert.equal(s.gtin,0);
});
test("admin route reads identity fields only and updates exactly the identifiers column; shared shell disables publication",()=>{
 const route=read("../src/pages/admin/product-seo-health.astro");
 assert.match(route,/verifyAdminAccess/);assert.match(route,/\.update\(\{merchant_identifiers:record\}\)/);
 assert.match(route,/\.eq\("updated_at",product.updated_at\)/);assert.doesNotMatch(route,/trigger-deploy|product_branch_availability|price_aed/);
 assert.match(read("../src/components/admin/AdminShell.astro"),/current !== "product-seo-health"/);
 assert.match(read("../src/components/ProductDetail.astro"),/assessIdentity\(product/);
});

test("mobile table confines the hidden header and scroll targets clear sticky navigation", () => {
  const css=read("../src/styles/admin/product-seo-health.css");
  assert.match(css,/\.kh-table-scroll\{position:relative;overflow:auto/);
  assert.match(css,/\.kh-root,\.kh-table-panel\{scroll-margin-top:82px\}/);
});
