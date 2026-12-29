import test from "node:test";
import assert from "node:assert/strict";
import { branchTyrePackage } from "../src/utils/branchTyrePackage.ts";
import { tyreSearchCopy } from "../src/utils/tyreSearchCopy.ts";
import { normalizeTyreSize } from "../src/utils/tyreResultsRoute.ts";
import { setPrice, tyreStock } from "../src/utils/tyreStock.ts";

const variants = [
  ["zeetex-hp6000-eco-215-55zr17-98w-xl-2026","Zeetex HP6000 Eco 215/55ZR17 98W XL","HP6000 Eco","215/55ZR17","98",199,796],
  ["otani-kc1000-215-55zr17-98w-xl-2026","Otani KC1000 215/55ZR17 98W XL","KC1000","215/55ZR17","98",279,1116],
  ["zeetex-hp6000-eco-245-45zr19-102w-xl-2026","Zeetex HP6000 Eco 245/45ZR19 102W XL","HP6000 Eco","245/45ZR19","102",299,1196],
];

for (const [slug,title,model,size,load,price,total] of variants) {
  test("Branch package and single-tyre SEO for "+slug, () => {
    const p = {slug, title, model, price, size_display:size, manufacture_year:2026, load_index:load,
      speed_rating:"W", brands:{slug:slug.split("-")[0], name:title.split(" ")[0]},
      product_branch_availability:["sharjah","dubai"].map(branch_id=>({branch_id, availability_status:"in_stock", quantity:4}))};
    assert.equal(normalizeTyreSize(size),size.replace("ZR","R"));
    for (const ar of [true,false]) {
      const label = branchTyrePackage(p,ar);
      assert.match(label,ar?/بلف مطاطي/:/rubber valve/);
      assert.equal(branchTyrePackage({title,slug,year:2026},ar),label);
      assert.equal(branchTyrePackage({...p,manufacture_year:2025},ar),undefined);
      assert.equal(branchTyrePackage({...p,title:title.replace("XL","")},ar),undefined);
      assert.equal(branchTyrePackage({...p,slug:"other"},ar),undefined);
      const seo = tyreSearchCopy(p,ar);
      assert.ok(seo.description.includes(String(price)));
      assert.ok(seo.description.includes(label));
      assert.ok(seo.title.includes(size));
      assert.ok(tyreSearchCopy({...p,price:price+10},ar).description.includes(String(price+10)));
      assert.ok(!tyreSearchCopy({...p,price_visible:false},ar).description.includes(label));
    }
    for (const branch of ["sharjah","dubai"]) assert.equal(setPrice(tyreStock(p),price,branch),total);
    p.product_branch_availability[0].quantity=3;
    assert.equal(setPrice(tyreStock(p),price,"sharjah"),null);
    assert.equal(setPrice(tyreStock(p),price,"dubai"),total);
  });
}
