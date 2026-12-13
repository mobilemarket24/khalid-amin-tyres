import assert from 'node:assert/strict';
import test from 'node:test';
import {randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createHandler,project} from '../private/wheel-server.mjs';
import {rims} from '../src/data/labRims.mjs';

const origin='https://preview.invalid';
const cfg={origin,seal:randomBytes(32).toString('hex'),anon:'fake-public',authUrl:'https://auth.invalid'};
const key=randomBytes(18).toString('hex');
const choice={make:'nissan',model:'patrol',year:'2025',modification:'abc12345'};
function setup(role=true){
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
    if(opts.method==='PUT')return new Response(Buffer.from('89504e470d0a1a0a1234','hex'));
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
  const params={template:'448',color:'1e4b82',rim:rims[0].file};
  for(const bad of [params,{...params,confirm:'preview',rim:'unknown'},{...params,confirm:'preview',color:'X'}]){
    assert.equal((await call('preview',bad)).statusCode,400);
  }
  assert.equal(calls.length,1);
  const r=await call('preview',{...params,confirm:'preview'});
  assert.equal(calls.length,2);
  assert.equal(calls[1].opts.method,'PUT');
  assert.equal(calls[1].url.pathname,'/v2/configurator/templates/448/fit/');
  assert.equal(calls[1].url.searchParams.get('url'),'https://khalidamintyres.com'+rims[0].path);
  assert.equal(r.headers['Content-Type'],'image/png');
  assert.equal(r.body,Buffer.from('89504e470d0a1a0a1234','hex').toString('base64'));
  for(const rim of rims)assert(readFileSync('public'+rim.path).length<1000000);
});
test('templates match the requested model and colours only contain hex codes',()=>{
  const vehicle={model:{slug:'patrol',name:'Patrol'},id:448};
  assert.equal(project('photos',[vehicle,{id:22,model:{slug:'wrong'}}],choice).length,1);
  assert.deepEqual(project('colours',[{name:'Blue',codes:['#1e4b82',null,'other']}],{}),[{name:'Blue',id:'1e4b82'}]);
});
