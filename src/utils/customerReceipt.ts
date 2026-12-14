export type Receipt = { proof:string; name:string; phone:string; ref:string };
let current: Receipt | undefined;
export const pendingReceipt=()=>current;
export function rememberReceipt(receipt?:Receipt) {
  current=receipt;
  document.dispatchEvent(new Event("kat:receipt"));
}

// The printed WEB reference is public to the recipient. Only this checkout has
// the random preimage. It never appears in a URL, PDF, DOM attribute or storage.
export async function prepareReceipt() {
  try {
    const hex=(bytes:Uint8Array)=>Array.from(bytes,n=>n.toString(16).padStart(2,"0")).join("");
    const proof=hex(crypto.getRandomValues(new Uint8Array(32)));
    const h=hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("KAT:receipt:v1:"+proof))));
    const id=[h.slice(0,8),h.slice(8,12),"4"+h.slice(13,16),"8"+h.slice(17,20),h.slice(20,32)].join("-");
    return {proof,id};
  } catch {
    // Keep ordinary guest checkout working even if Web Crypto hashing is disabled.
    return {proof:"",id:crypto.randomUUID()};
  }
}
