import { generateAuthenticationOptions,generateRegistrationOptions,verifyAuthenticationResponse,verifyRegistrationResponse } from "npm:@simplewebauthn/server@14.2.0";
const domain="khalidamintyres.com";
const sites=new Set(["https://"+domain,"https://www."+domain]);
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const sha=async value=>hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))));
const to64=bytes=>btoa(String.fromCharCode(...bytes));
const from64=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0));
const reply=(value,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store"}});
const fail=(error="invalid",status=400)=>reply({error},status);
const secret=x=>typeof x==="string"&&/^[0-9a-f]{64}$/.test(x);
const operations=new Set(["me","orders","offers","save","logout"]);
const algorithms=[-7,-257];
async function receiptId(proof) {
  const h=await sha("KAT:receipt:v1:"+proof);
  return `${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-8${h.slice(17,20)}-${h.slice(20,32)}`;
}
async function handle(request,db) {
  const origin=request.headers.get("origin");
  if (request.method!=="POST" || !sites.has(origin) ||
      !request.headers.get("content-type")?.startsWith("application/json")) return fail("origin",403);
  if (+request.headers.get("content-length")>32768) return fail();
  try {
    const body=await request.text();
    if (body.length>32768) return fail();
    const {action,purpose,response,challenge,name,phone,offers,proof,offset,account}=JSON.parse(body);
    const sid=request.headers.get("x-kat-session");
    const digest=secret(sid)?await sha(sid):null;
    if (operations.has(action)) {
      if (!digest) return fail("session",401);
      const arg={digest};
      if (action==="save") {
        if (!secret(proof)) return fail();
        arg.order=await receiptId(proof);
      }
      if (action==="orders") arg.offset=Number.isSafeInteger(offset)&&offset>=0?Math.min(offset,100000):0;
      if (action==="offers") {
        if (typeof offers!=="boolean") return fail();
        arg.offers=offers;
      }
      if (["offers","orders","save"].includes(action)) {
        if (typeof account!=="string" || !account) return fail();
        arg.account=account;
      }
      const data=await db(action,arg);
      return data.error?fail(data.error,data.error==="session"?401:409):reply(data);
    }
    const join=purpose==="register";
    if (!join && purpose!=="login") return fail();
    if (action==="begin") {
      const common={rpID:domain,timeout:110000};
      const options=join?await generateRegistrationOptions({
        ...common,rpName:"Khalid Amin Tyres",userName:"KAT-"+random().slice(0,12),
        attestationType:"none",supportedAlgorithmIDs:algorithms,
        authenticatorSelection:{residentKey:"required",requireResidentKey:true,userVerification:"required"}
      }):await generateAuthenticationOptions({...common,userVerification:"required"});
      const address=request.headers.get("x-kat-network")||request.headers.get("x-forwarded-for")?.split(",")[0]||"missing";
      const res=await db("challenge",{purpose,challenge:options.challenge,handle:join?options.user.id:null,bucket:await sha(address.slice(0,100))});
      return res.error?fail("limit",429):reply({options});
    }
    if (action!=="finish" || typeof challenge!=="string" || !/^[\w-]{43}$/.test(challenge)
      || !response || typeof response.id!=="string" || !/^[\w-]{1,1500}$/.test(response.id)
      || response.rawId!==response.id || response.type!=="public-key") return fail();
    const once=await db("consume",{purpose,challenge});
    if (!once.ok) return fail("expired");
    const verify={response,expectedOrigin:origin,expectedRPID:domain,expectedChallenge:challenge,requireUserVerification:true};
    const session=random();
    const args={digest:await sha(session),prior:digest};
    if (join) {
      if (typeof name!=="string" || !/^[\p{L}\p{M} .’'-]{2,80}$/u.test(name.trim()) ||
          !/\p{L}/u.test(name) || typeof phone!=="string" || !/^9715[0-9]{8}$/.test(phone) || typeof offers!=="boolean") return fail();
      const result=await verifyRegistrationResponse({...verify,requireUserPresence:true,supportedAlgorithmIDs:algorithms});
      if (!result.verified || !result.registrationInfo?.userVerified || !once.handle) return fail();
      const cred=result.registrationInfo.credential;
      if (cred.id!==response.id) return fail();
      Object.assign(args,{handle:once.handle,credential:cred.id,key:to64(cred.publicKey),counter:cred.counter,
        name:name.trim(),phone,offers});
    } else {
      const info=await db("key",{credential:response.id});
      if (!info.key || info.handle!==response.response.userHandle) return fail("passkey");
      const result=await verifyAuthenticationResponse({...verify,
        credential:{id:response.id,publicKey:from64(info.key),counter:info.counter}});
      if (!result.verified || !result.authenticationInfo.userVerified) return fail("passkey");
      Object.assign(args,{credential:response.id,counter:result.authenticationInfo.newCounter,previous:info.counter});
    }
    const data=await db(purpose,args);
    if (!data?.id) return fail("passkey");
    return reply({profile:data,session});
  } catch (err) {
    return err?.message==="storage"?fail("unavailable",503):fail("passkey");
  }
}
export {handle,receiptId};
