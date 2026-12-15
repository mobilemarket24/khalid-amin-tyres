import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {managedServices,blankServiceCopy,isServiceCopy,localServiceCopy} from '../src/data/managedServices.ts';
import {getLocalizedRoutes} from '../src/utils/localizedRoutes.ts';

test('All 16 management entries cover the correct existing bilingual branch routes',()=>{
 assert.equal(managedServices.length,16);
 assert.equal(new Set(managedServices.map(x=>x.path)).size,16);
 assert.equal(managedServices.filter(x=>x.branch==='sharjah').length,3);
 for(const {path,branch} of managedServices) {
   assert.equal(getLocalizedRoutes(path)?.ar,'/ar'+path);
   if(branch==='sharjah')assert.match(path,/-sharjah\/$/);
 }
 const dir=new URL('../supabase/migrations/',import.meta.url);
 const file=readdirSync(dir).find(x=>x.endsWith('_service_admin_content.sql'));
 const migration=readFileSync(new URL(file,dir),'utf8');
 const rows=[...migration.matchAll(/^\('([^']+)'\)[,;]/gm)].map(x=>x[1]);
 assert.deepEqual(rows,managedServices.map(x=>x.path));
});
test('Blank defaults do not replace existing EN/AR page content and overrides stay local',()=>{
 const blank=blankServiceCopy();
 assert.equal(isServiceCopy(blank),true);
 assert.deepEqual(localServiceCopy(undefined,false),{title:'',description:'',note:''});
 assert.deepEqual(localServiceCopy(blank,true),{title:'',description:'',note:''});
 blank.title[1]=' العربية ';
 blank.note[0]='English only';
 assert.deepEqual(localServiceCopy(blank,false),{title:'',description:'',note:'English only'});
 assert.deepEqual(localServiceCopy(blank,true),{title:'العربية',description:'',note:''});
 assert.equal(isServiceCopy({...blank,note:['a'.repeat(451),'']}),false);
 assert.equal(isServiceCopy({...blank,price:1}),false);
 assert.equal(isServiceCopy({...blank,title:'not a pair'}),false);
});
