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
