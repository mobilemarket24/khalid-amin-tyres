import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { rims } from '../src/data/labRims.mjs';

const lifetime = 45 * 60;
const headers = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
};
const cookie = (value, age) => '__Secure-katTrial=' + value +
  '; Path=/.netlify/functions/wheel-lab; HttpOnly; Secure; SameSite=Strict; Max-Age=' + age;
function reply(statusCode, value, setCookie) {
  return {statusCode, headers:{ ...headers, 'Content-Type':'application/json',
    ...(setCookie ? {'Set-Cookie':setCookie} : {}) }, body: JSON.stringify(value)};
}
const fail = (n, error) => reply(n, {error});
const aad = token => createHash('sha256').update(token).digest();
function pack(key, token, seal) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', seal, iv);
  cipher.setAAD(aad(token));
  const data = cipher.update(JSON.stringify({key, until:Date.now()+lifetime*1000}));
  return Buffer.concat([iv, data, cipher.final(), cipher.getAuthTag()]).toString('base64url');
}
function unpack(raw, token, seal) {
  try {
    const buf = Buffer.from(raw.match(/(?:^|;\s*)__Secure-katTrial=([A-Za-z0-9_-]+)/)[1], 'base64url');
    const decipher = createDecipheriv('aes-256-gcm', seal, buf.subarray(0,12));
    decipher.setAAD(aad(token));
    decipher.setAuthTag(buf.subarray(-16));
    const data = JSON.parse(Buffer.concat([decipher.update(buf.subarray(12,-16)),decipher.final()]).toString());
    return data.until > Date.now() ? data.key : null;
  } catch { return null; }
}

const slug = v => typeof v==='string' && /^[a-z0-9_.+-]{1,120}$/i.test(v);
const year = v => typeof v==='string' && /^(19|20)\d\d$/.test(v);
const template = v => typeof v==='string' && /^[1-9]\d{0,9}$/.test(v);
const routes = {
  connect: ['makes/',{}],
  models: ['models/',{make:slug}],
  years: ['years/',{make:slug, model:slug}],
  versions: ['modifications/',{make:slug, model:slug, year}],
  sizes: ['search/by_model/',{make:slug, model:slug, year, modification:slug}],
  photos: ['configurator/templates/',{make:slug, model:slug, generation:slug}],
  yearPhotos: ['configurator/templates/',{make:slug, model:slug, year}],
  colours: ['configurator/templates/ID/colors/',{template}],
  preview: ['configurator/templates/ID/fit/',{template}],
};
function requestFor(params, key) {
  const {action}=params;
  if (!Object.hasOwn(routes,action)) return null;
  const [path,fields] = routes[action];
  const url = new URL('https://api.wheel-size.com/v2/'+path.replace('ID',params.template||''));
  if (!path.startsWith('configurator/')) url.searchParams.set('region','medm');
  for (const [field,valid] of Object.entries(fields)) {
    if (!valid(params[field])) return null;
    if (field!=='template') url.searchParams.set(field,params[field]);
  }
  if (action==='preview') {
    const rim = rims.find(r=>r.file===params.rim);
    if (!rim || (params.color && !/^[\da-f]{6}$/i.test(params.color))) return null;
    if(params.source==='url')url.searchParams.set('url','https://khalidamintyres.com'+rim.path);
    else if(params.source!=='file')return null;
    if (params.color) url.searchParams.set('color',params.color);
  }
  url.searchParams.set('user_key',key);
  return url;
}

// Only return fields needed by this interface. Never pass through request
// metadata, credential-bearing URLs, upstream headers, or error bodies.
const str = x => typeof x==='string' || typeof x==='number' ? String(x).slice(0,180) : '';
const list = x => Array.isArray(x) ? x.map(v=>str(v?.name ?? v)).filter(Boolean) : [str(x)].filter(Boolean);
const join = a => [...new Set(a.map(str).filter(Boolean))].join(' · ');
const name = d => str(d.name_en || d.name || d.slug);
function generation(d) {
  return join([d.generation?.name, d.generation?.platform]);
}
function generationId(d){
  return slug(d.generation?.slug)?d.generation.slug:'';
}
function version(d) {
  return join([d.name, d.trim, list(d.trim_levels).join(', '), generation(d), d.body,
    d.engine?.fuel, d.engine?.power?.hp ? d.engine.power.hp+' hp' : '', d.engine?.code]) || str(d.slug);
}
function axle(w) {
  if (!w) return null;
  const tire = str(w.tire || w.tire_full);
  if (!tire) return null;
  return {tire, rim:str(w.rim), spec:str(w.load_index)+str(w.speed_index)};
}
export function project(action, rows, params) {
  if (action==='sizes') {
    return rows.filter(d=>d.slug===params.modification && (!d.make?.slug || d.make.slug===params.make) &&
      (!d.model?.slug || d.model.slug===params.model) &&
      (!d.start_year || Number(d.start_year)<=Number(params.year)) &&
      (!d.end_year || Number(d.end_year)>=Number(params.year)) &&
      (!Array.isArray(d.regions) || !d.regions.length ||
        d.regions.some(r=>/^(medm|middle east)$/i.test(r?.slug || r?.code || r?.name || r))))
      .map(d=>({
        name:version(d), generation:generationId(d),
        pcd:str(d.technical?.bolt_pattern), rearPcd:str(d.technical?.rear_axis_bolt_pattern),
        wheels:(d.wheels||[]).map(w=>({
          oe:w.is_stock===true ? true : w.is_stock===false ? false : null,
          front:axle(w.front), rear:axle(w.rear), single:w.showing_fp_only===true,
          xl:w.is_extra_load_tires===true, runFlat:w.is_runflat_tires===true,
        })).filter(w=>w.front || w.rear)
      }));
  }
  if (action==='photos'||action==='yearPhotos') return rows.filter(d=>template(str(d.id)) &&
    generationId(d) && generationId(d)===params.generation &&
    (!d.generation.start || d.generation.start<=Number(params.year)) &&
    (!d.generation.end || d.generation.end>=Number(params.year)) &&
    d.make?.slug===params.make && d.model?.slug===params.model)
    .map(d=>({id:str(d.id),gen:generationId(d),
      name:join([d.model?.name,generation(d),d.body?.name,d.body?.type,d.body?.doors_number && d.body.doors_number+' doors','#'+d.id])}));
  if (action==='colours') return rows.flatMap(d=>list(d.codes).map(code=>({
    id:code.replace(/^#/,''), name:name(d)
  })).filter(c=>/^[0-9a-f]{6}$/i.test(c.id)));
  return rows.map(d=>({id:str(d.slug??d.name),name:action==='versions'?version(d):name(d),
    ...(action==='versions'?{gen:generationId(d)}:{})}))
    .filter(o=>action==='years'?year(o.id):slug(o.id));
}

function photoError(status, error){
  return reply(502,{error,upstream:status});
}
function imageType(bytes){
  if(bytes.subarray(0,3).toString('hex')==='ffd8ff')return 'image/jpeg';
  if(bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a')return 'image/png';
  if(bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP')return 'image/webp';
}
function imageResponse(raw,status){
  // Preserve the complete original, including branding. Only inline raster
  // bytes can reach the browser. Never follow URLs supplied in a response.
  let bytes=raw;
  if(raw.length>5900000)return photoError(status,'photoLarge');
  if(!imageType(bytes)){
    let data=raw.toString('utf8').trim();
    if(data.startsWith('{') || data.startsWith('"')){
      try{
        const parsed=JSON.parse(data);
        const result=parsed?.data??parsed;
        const payload=result?.image??result?.base64??result?.image_base64??result;
        if(typeof payload!=='string')return photoError(status,'photoJson');
        data=payload;
      }catch{return photoError(status,'photoJson');}
    }
    data=data.replace(/^data:image\/(?:png|jpeg|webp);base64,/i,'').replace(/\s/g,'');
    if(!data || /[^A-Za-z0-9+/=]/.test(data))return photoError(status,'photoFormat');
    bytes=Buffer.from(data,'base64');
  }
  if(bytes.length>4300000)return photoError(status,'photoLarge');
  const type=imageType(bytes);
  if(!type)return photoError(status,'photoFormat');
  return {statusCode:200,headers:{...headers,'Content-Type':type},isBase64Encoded:true,body:bytes.toString('base64')};
}

export function createHandler(config, send=fetch) {
  const {origin,authUrl,anon} = config;
  const seal = Buffer.from(config.seal,'hex');
  return async event=>{
    if (event.httpMethod!=='POST') return fail(405,'method');
    const h = new Headers(event.headers);
    if (!origin || h.get('origin')!==origin || h.get('host')!==new URL(origin).host ||
        h.get('content-type')?.split(';')[0]!=='application/json' || h.get('x-kat-trial')!=='1') return fail(403,'origin');
    if (!event.body || event.body.length>3000 || event.isBase64Encoded) return fail(400,'request');
    let p;
    try { p=JSON.parse(event.body); } catch {return fail(400,'request');}
    if (!p || typeof p.action!=='string') return fail(400,'request');
    if (p.action==='clear') return reply(200,{ok:true},cookie('',0));
    const token=h.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token || token===anon) return fail(401,'signin');
    try {
      const r=await send(new URL('/rest/v1/rpc/is_admin',authUrl),{
        method:'POST',headers:{Authorization:'Bearer '+token,apikey:anon,'Content-Type':'application/json'},
        body:'{}',redirect:'error',signal:AbortSignal.timeout(5500)
      });
      if (r.status===401 || r.status===403) return fail(401,'signin');
      if (!r.ok) return fail(503,'auth');
      if (await r.json()!==true) return fail(403,'role');
    } catch {return fail(503,'auth');}
    const preset=config.key || process.env.WHEEL_SIZE_SANDBOX_KEY;
    if (p.action==='access') return reply(200,{preset:Boolean(preset)});
    const key = preset || (p.action==='connect'?p.key:unpack(h.get('cookie')||'',token,seal));
    if (typeof key!=='string'||!/^[A-Za-z0-9_.~-]{8,256}$/.test(key)) return fail(400,'key');
    if (['sizes','preview'].includes(p.action) && p.confirm!==p.action) return fail(400,'explicit');
    const templates=p.action==='photos'||p.action==='yearPhotos';
    if(templates && (!year(p.year)||!slug(p.generation)))return fail(400,'request');
    const url=requestFor(p,key);
    if (!url) return fail(400,'request');
    const image=p.action==='preview';
    try {
      let body;
      if(image && p.source==='file'){
        const jpeg=config.uploads?.[p.rim];
        if(!jpeg)return fail(503,'photoFile');
        body=new FormData();
        body.append('file',new Blob([Buffer.from(jpeg,'base64')],{type:'image/jpeg'}),p.rim.replace(/\.webp$/,'.jpg'));
      }
      const r=await send(url,{method:image?'PUT':'GET',body,headers:{Accept:image?'*/*':'application/json'},
        redirect:'error', signal:AbortSignal.timeout(image?22500:11500)});
      if (!r.ok) {
        if (r.status===429) return fail(429,'quota');
        if(image){
          if([401,403].includes(r.status))return photoError(r.status,'photoAccess');
          if(r.status===404)return photoError(404,'photoMissing');
          if([413,415].includes(r.status))return photoError(r.status,'photoFile');
          if([400,422].includes(r.status)){
            const detail=await r.json().catch(()=>({}));
            const keys=Object.keys(detail?.errors??detail??{});
            return photoError(r.status,keys.includes('color')?'photoColor':
              keys.some(f=>['file','url','rim','image'].includes(f))?'photoFile':'photoRejected');
          }
          return photoError(r.status,'photoService');
        }
        if ([401,403].includes(r.status)) return fail(403,'plan');
        if (r.status===404) return fail(404,'empty');
        return fail(502,'provider');
      }
      if (image) {
        return imageResponse(Buffer.from(await r.arrayBuffer()),r.status);
      }
      const {data}=await r.json();
      if (!Array.isArray(data)) return fail(502,'provider');
      const rows=project(p.action,data,p);
      if (JSON.stringify(rows).includes(key)) return fail(502,'provider');
      if(templates)return reply(200,{rows,returned:data.length});
      return reply(200,{rows},p.action==='connect' && !preset ? cookie(pack(key,token,seal),lifetime) : undefined);
    } catch(e) {return fail(502,image?(e.name==='TimeoutError'?'photoTimeout':'photoService'):'provider');}
  };
}
