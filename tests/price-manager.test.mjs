import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pricingPayload} from '../src/lib/pricing/commit.js'
import {withQuotedPrices} from '../src/lib/pricing/quotedPrices.mjs'

const rows = {
 rim:{slug:'silver-1063-17x8-5-6x139-7-et0',rim4:true,rawPrice:475,rawAlt:null},
 set:{slug:'staggered',rawPrice:2590,rawAlt:2590},
 single:{slug:'tyre',rawPrice:2049,rawAlt:2050}
}
const get=id=>rows[id]
test('Only allowed amounts are sent, in native units with previous values',()=>{
 const result=pricingPayload(5,[{id:'rim',price:2000,sharjah:3,cost:699},{id:'set',price:2400},{id:'single',price:2100}],[],get)
 assert.deepEqual(result,{version:5,offers:[],prices:[
  {id:'rim',slug:rows.rim.slug,old:475,alt:null,price:500},
  {id:'set',slug:'staggered',old:2590,alt:2590,price:2400},
  {id:'single',slug:'tyre',old:2049,alt:2050,price:2100}
 ]})
 for (const price of [1999.01,NaN,0,-2,999.001])assert.throws(()=>pricingPayload(0,[{id:'rim',price}],[],get))
 assert.throws(()=>pricingPayload(0,[{id:'gone',price:999}],[],get))
})
test('Promotion does not stage a regular price or send private costs or stock',()=>{
 const o={id:'single',uid:'new',deal:7900,factor:4,start:1,end:2,branches:['dubai'],services:['نصب'],oil:20,stopped:false}
 const result=pricingPayload(2,[],[{...o,sharjah:6,price:70,cost:19}],get)
 assert.deepEqual(result,{version:2,prices:[],offers:[{...o,slug:'tyre',old:2049,alt:2050}]})
})
test('Previously reviewed set-price quotation follows the per-piece amount, new wording is untouched',()=>{
 const rim={slug:rows.rim.slug,price:475,faq:[{question:'What does AED 1,900 cover?'}]}
 assert.equal(withQuotedPrices(rim),rim)
 assert.equal(withQuotedPrices({...rim,price:500}).faq[0].question,'What does AED 2,000 cover?')
 assert.equal(withQuotedPrices({...rim,price:500,description:'A different service for AED 1,900'}).description,'A different service for AED 1,900')
})

