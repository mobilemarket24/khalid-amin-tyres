import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { showOrderPdf } from '../src/utils/orderPdfLinks.ts';

const read = path=>readFileSync(new URL('../src/'+path,import.meta.url),'utf8');
test('the public HTML never contains a receipt link without a destination',()=>{
 const src=read('components/WebsiteOrderRequest.astro');
 assert.doesNotMatch(src,/<a\b[^>]*\bdata-order-(?:download|open)\b/);
 assert.match(src,/data-order-pdf-actions/);
 assert.match(src,/data-open-label=\{t\("Open PDF", "فتح ملف PDF"\)\}/);
 assert.match(src,/data-download-label=\{t\("Download pro forma PDF", "تنزيل الفاتورة الأولية PDF"\)\}/);
});
function fixture(ar){
 const view=new EventTarget();
 const actions={
  dataset: {downloadLabel:ar?'تنزيل':'Download',openLabel:ar?'فتح ملف PDF':'Open PDF'},
  ownerDocument:{defaultView:view,createElement(tag){assert.equal(tag,'a');return {dataset:{}};}},
  links:[],
  replaceChildren(...links){
    for(const link of links)assert.match(link.href,/^blob:/);
    this.links=links;
  }
 };
 return {view,actions};
}
for(const ar of [false,true]){
 test('receipt links attach together, have a usable file and survive back navigation '+(ar?'AR':'EN'),async()=>{
  const {view,actions}=fixture(ar);
  const pdf=new Blob(['%PDF-1.4'],{type:'application/pdf'});
  showOrderPdf(actions,pdf,'TEST');
  const [download,open]=actions.links;
  assert.equal(actions.links.length,2);
  assert.equal(download.href,open.href);
  assert.equal(download.download,'TEST-unpaid.pdf');
  assert.equal(open.textContent,actions.dataset.openLabel);
  assert.equal(download.textContent,actions.dataset.downloadLabel);
  assert.equal(open.target,'_blank');
  assert.equal(open.rel,'noopener noreferrer');
  view.dispatchEvent(Object.assign(new Event('pagehide'),{persisted:true}));
  assert.equal(await (await fetch(open.href)).text(),'%PDF-1.4');
  view.dispatchEvent(Object.assign(new Event('pagehide'),{persisted:false}));
  await assert.rejects(fetch(open.href));
 });
}
test('an empty receipt is not offered and a subsequent retry can succeed',()=>{
 const {actions,view}=fixture(false);
 assert.throws(()=>showOrderPdf(actions,new Blob(),'TEST'));
 assert.equal(actions.links.length,0);
 showOrderPdf(actions,new Blob(['%PDF-1.4']),'TEST');
 assert.equal(actions.links.length,2);
 view.dispatchEvent(new Event('pagehide'));
});
