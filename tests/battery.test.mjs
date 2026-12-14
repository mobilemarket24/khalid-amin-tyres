import {test} from "node:test";
import assert from "node:assert/strict";
import {batteryMessage, searchCode} from "../src/utils/battery.ts";
import {batteries, batteryBrands, capacities} from "../src/data/dubaiBatteries.ts";
import {localizePath} from "../src/utils/localizedRoutes.ts";

test("Dubai battery catalogue has no duplicates, prices or internal records",()=>{
  assert.equal(new Set(batteries.map(v=>[v.brand,v.model,v.ah].join("|"))).size,batteries.length);
  for(const item of batteries) {
    assert.deepEqual(Object.keys(item).sort(),["ah","brand","model"]);
    assert.ok(item.model && item.brand);
    assert.ok(item.ah===null||item.ah>0);
  }
  assert.equal(batteryBrands.length,8);
  assert.deepEqual(capacities,[40,44,45,50,55,60,66,70,74,80,90,95,96,100]);
  assert.equal(localizePath("/car-battery-dubai/#range",true),"/ar/car-battery-dubai/#range");
});
test("Battery filters support UAE plate label formats and Arabic digits",()=>{
  assert.equal(searchCode("١٠٥ D٣١-l"),"105d31l");
  assert.equal(searchCode("۹۰ Ah"),"90ah");
  assert.equal(searchCode("AC Delco"),"acdelco");
});
test("An in-store battery request never carries a prior mobile location",()=>{
  for(const ar of [false,true]){
    const base={ar, area:"Downtown",car:"Example car",year:"2021",reason:"check",battery:"Bosch AGM"};
    const store=batteryMessage({...base,service:"shop"});
    assert.ok(!store.includes("Downtown"));
    assert.ok(store.includes("Bosch AGM") && store.includes("2021"));
    assert.ok(store.includes(ar?"القوز":"Al Quoz"));
    const mobile=batteryMessage({...base,service:"mobile",battery:""});
    assert.ok(mobile.includes("Downtown") && !mobile.includes("Bosch"));
  }
});
