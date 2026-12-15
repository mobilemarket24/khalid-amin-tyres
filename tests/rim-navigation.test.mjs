import {test} from 'node:test';
import assert from 'node:assert/strict';
import {listedRims,rimNavigation} from '../src/lib/rimCollection.ts';
const store=(branch_id,availability_status='in_stock')=>({branch_id,availability_status});
const rim=(slug,diameter,name)=>({slug,status:'active',product_type:'rim',brands:name?{name}:null,rim_diameter:diameter,product_branch_availability:[store('dubai'),store('sharjah')]});
test('Count unbranded finishes once and keep the dedicated gallery until another line appears',()=>{
 const rows=[rim('grey',24),rim('black',24),rim('x',17,'Titania')];
 const special=new Set(['grey','black']);
 const menu=rimNavigation(rows,special);
 assert.equal(menu.total,3);
 assert.deepEqual(menu.sizes.map(s=>[s.value,s.count,s.collection]),[['17',1,false],['24',2,true]]);
 assert.deepEqual(menu.brands,[{name:'Titania',count:1,featured:true}]);
 assert.equal(rimNavigation([...rows,rim('other',24,'New')],special).sizes[1].collection,false);
});
test('Use the same catalogue rules for hidden, limited, special order, and unavailable products',()=>{
 const p=rim('r',20,'R');
 const rows=[p,{...p,product_type:'tyre'},{...p,status:'draft'},...['limited','order_only','unknown','out_of_stock'].map(status=>({...p,slug:status,product_branch_availability:[store('dubai',status)]}))];
 assert.deepEqual(listedRims(rows).map(r=>r.p.slug),['r','limited','order_only']);
 assert.equal(rimNavigation(rows,new Set()).total,3);
});
test('New sizes and all brands are included while only three brands are featured',()=>{
 const rows=Array.from({length:30},(_,i)=>rim('r'+i,15+i%8,'A & B '+i));
 rows.push(rim('new',24,'Z'),rim('more',17,'Z'));
 const menu=rimNavigation(rows,new Set());
 assert.equal(menu.sizes.length,9);
 assert.equal(menu.brands.length,31);
 assert.equal(menu.brands.filter(b=>b.featured).length,3);
 assert.ok(menu.brands.find(b=>b.name==='Z').featured);
});
test('A rim created with the display field in the admin form reaches the matching size filter',()=>{
 const cases=[['20x9 5x112','20'],['24×10','24'],['17 x 8.5 ET 0','17'],['٢٢×٩','22'],['۱۸ اینچ','18'],['19x8.5J 5x112','19'],['20″','20'],['19-inch','19'],['17.5x6.75','17.5'],['6x139.7',''],['10x112',''],['275/45R21',''],['','']];
 for (const [size_display,expected] of cases) {
   const product={...rim('test',null,'Test'),size_display};
   assert.equal(listedRims([product])[0].diameter,expected);
   assert.equal(rimNavigation([product],new Set()).sizes[0]?.value??'',expected);
   assert.equal(listedRims([{...product,rim_diameter:21}])[0].diameter,'21');
 }
});
test('Both style groups are immediately visible but only when present in the published catalogue',()=>{
 const rows=['7SEVEN','Method Race Wheels','Titania','Titania','GMC','GMC','GMC','Cadillac',null]
   .map((name,i)=>rim('option'+i,i>3?24:17,name));
 const menu=rimNavigation(rows,new Set());
 assert.deepEqual(menu.brands.filter(b=>b.featured).map(b=>[b.name,b.count]),[['Cadillac',1],['GMC',3],['Titania',2]]);
 assert.equal(menu.total,9);
 assert.equal(menu.brands.length,5);
 assert.ok(!rimNavigation(rows.slice(0,7),new Set()).brands.some(b=>b.name==='Cadillac'));
});
