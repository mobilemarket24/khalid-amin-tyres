import assert from 'node:assert/strict';
import test from 'node:test';
import {randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createHandler,project} from '../private/wheel-server.mjs';
import {rims} from '../src/data/labRims.mjs';

const origin='https://preview.invalid';
const cfg={origin,seal:randomBytes(32).toString('hex'),anon:'fake-public',authUrl:'https://auth.invalid',
  uploads:{[rims[0].file]:readFileSync('public'+rims[0].path).toString('base64')}};
const key=randomBytes(18).toString('hex');
const choice={make:'nissan',model:'patrol',year:'2025',modification:'abc12345'};
function setup(role=true,respond){
  const calls=[];
  let cookie='';
  const handler=createHandler(cfg,async (url,opts)=>{
    if(url.origin===cfg.authUrl){
      assert.equal(url.pathname,'/rest/v1/rpc/is_admin');
      return Response.json(role);
    }
    calls.push({url,opts});
    assert.equal(url.origin,'https://api.wheel-size.com');
    assert.equal(url.searchParams.get('user_key'),key);
    if(opts.method==='PUT')return respond?respond():new Response(Buffer.from('89504e470d0a1a0a1234','hex'));
    if(url.pathname.endsWith('/models/'))return new Response('forbidden '+key,{status:403});
    return Response.json({data:[{slug:'nissan',name:'Nissan'}],meta:{secret:key}});
  });
  async function call(action,params={},overrides={}){
    const headers={origin,host:'preview.invalid',authorization:'Bearer session-a','x-kat-trial':'1','content-type':'application/json',cookie,...overrides};
    const r=await handler({httpMethod:'POST',headers,body:JSON.stringify({action,...params})});
    if(r.headers['Set-Cookie'])cookie=r.headers['Set-Cookie'].split(';')[0];
    assert(!JSON.stringify(r).includes(key));
    assert.match(r.headers['Cache-Control'],/no-store/);
    return r;
  }
  return {calls,call};
}
test('closed to guests, non-admin staff and cross-origin requests',async()=>{
  const {calls,call}=setup(false);
  assert.equal((await call('connect',{key},{authorization:''})).statusCode,401);
  assert.equal((await call('connect',{key},{origin:'https://other.invalid'})).statusCode,403);
  assert.equal((await call('connect',{key})).statusCode,403);
  assert.equal(calls.length,0);
});
test('key is sealed in a short-lived session, bound to the caller and cleared on exit',async()=>{
  const {calls,call}=setup();
  assert.equal((await call('access')).statusCode,200);
  assert.equal(calls.length,0);
  const r=await call('connect',{key});
  assert.equal(r.statusCode,200);
  assert.match(r.headers['Set-Cookie'],/HttpOnly; Secure; SameSite=Strict; Max-Age=2700/);
  assert.equal(calls[0].url.pathname,'/v2/makes/');
  assert.equal(calls[0].url.searchParams.get('region'),'medm');
  assert.equal((await call('years',choice,{authorization:'Bearer session-b'})).statusCode,400);
  assert.equal((await call('models',choice)).statusCode,403);
  assert.equal((await call('clear')).statusCode,200);
  assert.equal((await call('years',choice)).statusCode,400);
  assert.equal(calls.length,2);
});
test('no automatic search, no other region, only an explicit, exact modification',async()=>{
  const {calls,call}=setup();
  await call('connect',{key});
  await call('versions',choice);
  assert.equal((await call('sizes',choice)).statusCode,400);
  assert.equal((await call('sizes',{...choice,confirm:'sizes',year:''})).statusCode,400);
  assert.equal(calls.length,2);
  assert.equal((await call('sizes',{...choice,confirm:'sizes',region:'usdm'})).statusCode,200);
  assert.equal(calls.length,3);
  const url=calls[2].url;
  assert.equal(url.pathname,'/v2/search/by_model/');
  assert.equal(url.searchParams.get('region'),'medm');
  assert.equal(url.searchParams.get('modification'),choice.modification);
});
test('retain OE classification and staggered axles and ignore unrelated records',()=>{
  const data={slug:choice.modification,name:'Test',regions:['medm'],wheels:[
    {is_stock:true,front:{tire:'235/35R20'},rear:{tire:'275/30R20'}},
    {is_stock:false,front:{tire:'235/40R19'},showing_fp_only:true},
    {front:{tire:'235/45R18'}}]};
  const result=project('sizes',[data,{...data,slug:'other'},{...data,regions:['usdm']},{...data,start_year:2026}],choice);
  assert.equal(result.length,1);
  assert.deepEqual(result[0].wheels.map(w=>w.oe),[true,false,null]);
  assert.equal(result[0].wheels[0].rear.tire,'275/30R20');
  assert.equal(result[0].wheels[0].front.tire,'235/35R20');
  assert.equal(result[0].wheels[2].rear,null);
});
test('preview only on explicit request, valid colour and exact catalogue image',async()=>{
  const {calls,call}=setup();
  await call('connect',{key});
  const params={template:'448',color:'1e4b82',rim:rims[0].file,source:'file'};
  for(const bad of [params,{...params,confirm:'preview',source:'unknown'},{...params,confirm:'preview',rim:'unknown'},{...params,confirm:'preview',color:'X'}]){
    assert.equal((await call('preview',bad)).statusCode,400);
  }
  assert.equal(calls.length,1);
  const r=await call('preview',{...params,confirm:'preview'});
  assert.equal(calls.length,2);
  assert.equal(calls[1].opts.method,'PUT');
  assert.equal(calls[1].url.pathname,'/v2/configurator/templates/448/fit/');
  assert.equal(calls[1].url.searchParams.has('url'),false);
  const upload=calls[1].opts.body.get('file');
  assert.equal(upload.type,'image/jpeg');
  assert.deepEqual(Buffer.from(await upload.arrayBuffer()),readFileSync('public'+rims[0].path));
  assert.equal((await call('preview',{...params,source:'url',confirm:'preview'})).statusCode,200);
  assert.equal(calls[2].url.searchParams.get('url'),'https://khalidamintyres.com'+rims[0].path);
  assert.equal(calls[2].opts.body,undefined);
  assert.equal(r.headers['Content-Type'],'image/png');
  assert.equal(r.body,Buffer.from('89504e470d0a1a0a1234','hex').toString('base64'));
  for(const rim of rims)assert(readFileSync('public'+rim.path).length<1000000);
});
test('Patrol Y63 excludes Y62, missing generation, stale years and unrelated models',async()=>{
  const vehicle={make:{slug:'nissan'},model:{slug:'patrol',name:'Patrol'},id:448,
    generation:{name:'VII',platform:'Y63',slug:'gen63',start:2024}};
  const rows=[vehicle,{...vehicle,id:4366,generation:{platform:'Y62',slug:'gen62'}},
    {...vehicle,id:3,generation:null},{...vehicle,id:4,generation:{...vehicle.generation,end:2024}},
    {...vehicle,id:5,model:{slug:'wrong'}}];
  assert.equal(project('versions',[{...vehicle,slug:'eng38'}],choice)[0].gen,'gen63');
  assert.deepEqual(project('photos',rows,{...choice,generation:'gen63'}).map(r=>r.id),['448']);
  assert.deepEqual(project('photos',rows,choice),[]);
  const {calls,call}=setup();
  await call('connect',{key});
  assert.equal((await call('photos',choice)).statusCode,400);
  await call('photos',{...choice,generation:'gen63'});
  assert.equal(calls.length,2);
  assert.equal(calls[1].url.searchParams.get('generation'),'gen63');
  assert.equal(calls[1].url.searchParams.has('year'),false);
  assert.equal((await call('yearPhotos',choice)).statusCode,400);
  const byYear=await call('yearPhotos',{...choice,generation:'gen63'});
  assert.deepEqual(JSON.parse(byYear.body),{returned:1,rows:[]});
  assert.equal(calls.length,3);
  assert.equal(calls[2].url.searchParams.get('year'),'2025');
  assert.equal(calls[2].url.searchParams.has('generation'),false);
  assert.deepEqual(project('yearPhotos',rows,{...choice,generation:'gen63'}).map(r=>r.id),['448']);
  assert.deepEqual(project('colours',[{name:'Blue',codes:['#1e4b82',null,'other']}],{}),[{name:'Blue',id:'1e4b82'}]);
});
test('one click per photo, fixed diagnostic codes, no upstream details or credentials',async()=>{
  for(const [status,details,error] of [
    [400,{file:[key]},'photoFile'],[422,{color:key},'photoColor'],[400,{detail:key},'photoRejected'],
    [403,{message:key},'photoAccess'],[404,{},'photoMissing'],[415,{},'photoFile'],[503,{},'photoService'],
    [200,{data:{url:'https://example.invalid/'+key}},'photoJson']
  ]){
    const {calls,call}=setup(true,()=>Response.json(details,{status}));
    await call('connect',{key});
    const r=await call('preview',{template:'4366',rim:rims[0].file,source:'file',confirm:'preview'});
    assert.deepEqual(JSON.parse(r.body),{upstream:status,error});
    assert.equal(calls.length,2);
  }
});
test('preserves complete inline image and rejects unsupported payloads',async()=>{
  const jpeg=cfg.uploads[rims[0].file];
  for(const payload of [jpeg,'data:image/jpeg;base64,'+jpeg,JSON.stringify({data:{image:jpeg}}),'<html>error</html>']){
    const {call,calls}=setup(true,()=>new Response(payload));
    await call('connect',{key});
    const r=await call('preview',{template:'448',rim:rims[0].file,source:'file',confirm:'preview'});
    if(payload.startsWith('<'))assert.equal(JSON.parse(r.body).error,'photoFormat');
    else {assert.equal(r.headers['Content-Type'],'image/jpeg');assert.equal(r.body,jpeg);}
    assert.equal(calls.length,2);
  }
});
