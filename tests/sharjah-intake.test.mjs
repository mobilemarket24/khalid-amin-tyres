import test from "node:test";
import assert from "node:assert/strict";
import { sharjahIntake, sharjahContactNumber } from "../src/utils/sharjahIntake.ts";

const fields = ["971500000000","tyre","275/60R20","mobile","Al Majaz"];
const duplicate = {code:"23505",message:'duplicate key value violates unique constraint "leads_pkey"'};

test("ambiguous timeout after a commit keeps the same private UUID and measurement reference",()=>{
  const queue = sharjahIntake();
  const a = queue.start(fields);
  assert.equal(a.retry,false);
  assert.match(a.reference,/^Q-[A-F0-9]{20}$/);
  const timeout={code:"",message:"AbortError"};
  assert.equal(queue.result(a,timeout),timeout);
  const b=queue.start([...fields]);
  assert.equal(b.id,a.id); assert.equal(b.reference,a.reference);
  assert.equal(queue.result(b,duplicate),null);
  assert.notEqual(queue.start(fields).id,a.id);
});
test("a retry that actually inserts is accepted and starts a new cycle",()=>{
  const form=sharjahIntake();
  const a=form.start(fields), b=form.start(fields);
  assert.equal(b.id,a.id);assert.equal(form.result(b,null),null);
  assert.notEqual(form.start(fields).id,b.id);
});
test("changed payload, explicit reset and another form do not reuse an ID",()=>{
  for (const i of fields.keys()){
    const form=sharjahIntake(), a=form.start(fields);
    const changed=fields.with(i,fields[i]+"!");
    const b=form.start(changed);
    assert.notEqual(a.id,b.id);
    assert.throws(()=>form.result(a,duplicate));
    form.clear();
    assert.notEqual(form.start(changed).id,b.id);
    assert.notEqual(sharjahIntake().start(fields).id,a.id);
  }
});
test("never claim success for a first collision, policy error or different constraint",()=>{
  const form=sharjahIntake();
  const first=form.start(fields);
  assert.equal(form.result(first,duplicate),duplicate);
  assert.notEqual(form.start(fields).id,first.id);
  for(const e of [{code:"42501"}, {code:"23505",message:'constraint "other_key"'},{code:"23505"}, {code:"PGRST101"}]){
    form.start(fields);
    assert.equal(form.result(form.start(fields),e),e);
  }
});
test("Sharjah full contact phone normalization covers English, Persian, Arabic and explicit international formats",()=>{
  for(const n of ["050 000 0000","+971500000000","00971500000000","۰۵۰۰۰۰۰۰۰۰","٠٥٠٠٠٠٠٠٠٠"]) assert.equal(sharjahContactNumber(n),"971500000000");
  for(const n of ["123","9715","۰۰۹۷۱۱","++971500000000","9714 000 0000","a0500000000",""])assert.equal(sharjahContactNumber(n),"");
  assert.equal(sharjahContactNumber("+44 7700 900000"),"447700900000");
});
