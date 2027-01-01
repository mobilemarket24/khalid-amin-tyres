import test from "node:test";
import assert from "node:assert/strict";
import { contactSlot, enableContactSpace } from "../src/utils/contactDock.ts";

const box = (top, bottom, left = 20, right = 300) => ({top, bottom, left, right});
const screen = { width:320, base:624, ceiling:90, inset:16, button:44, gap:6, rtl:false };

test("prefer the normal edge, including RTL, and keep the tray clear", () => {
  const obstacle = [box(530,640,160,320)];
  assert.equal(contactSlot(screen, obstacle).lift, 100);
  assert.equal(contactSlot({...screen,rtl:true}, obstacle).lift, 0);
  assert.equal(contactSlot(screen, [box(530,640),box(414,525)]).lift,216);
});

test("use a horizontal pair in the only free gap between footer links", () => {
  const slot = contactSlot(screen,[box(100,444),box(524,640)]);
  assert.equal(slot.row,true);
  assert.ok(slot.lift >= 105 && slot.lift <= 130);
});

test("keep a usable position when only the opposite edge fits", () => {
  const slot = contactSlot(screen,[box(80,640,142,300)]);
  assert.equal(slot.flip, true);
  assert.equal(slot.lift,0);
});

test("dense content never disables contacts, including above fixed controls", () => {
  const slot = contactSlot(screen,[box(80,490),{...box(490,640),pinned:true}]);
  assert.ok(slot.row && slot.lift >= 140 && slot.lift < 400);
});

test("in a viewport filled with links, keep order controls clear", () => {
  const slot = contactSlot(screen,[box(80,640),{...box(520,640),primary:true}]);
  assert.equal(slot.lift,110);
  assert.equal(slot.row,true);
});

function fakeSummary(){
  const target = new EventTarget();
  let clicks=0;
  target.click=()=>clicks++;
  enableContactSpace(target);
  return {count:()=>clicks,fire:(type,init={})=>{
    const event=Object.assign(new Event(type,{cancelable:true}),{key:" "},init);
    target.dispatchEvent(event);
    return event.defaultPrevented;
  }};
}

test("Space completes exactly once on keyup, even with autorepeat", () => {
  const s=fakeSummary();
  assert.equal(s.fire("keydown"),true);
  s.fire("keydown",{repeat:true});
  assert.equal(s.count(),0);
  assert.equal(s.fire("keyup"),true);
  s.fire("keyup");
  assert.equal(s.count(),1);
});
test("leave Enter and modified keys native, cancel pending Space on blur or Escape", () => {
  const s=fakeSummary();
  for(const opts of [{key:"Enter"},{ctrlKey:true},{altKey:true},{metaKey:true},{shiftKey:true},{isComposing:true}]){
    assert.equal(s.fire("keydown",opts),false);
    assert.equal(s.fire("keyup",opts),false);
  }
  s.fire("keydown");s.fire("blur");s.fire("keyup");
  s.fire("keydown");s.fire("keydown",{key:"Escape"});s.fire("keyup");
  assert.equal(s.count(),0);
});
