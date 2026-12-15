import {isServiceCopy,managedServiceByPath,type ServiceCopy} from '../data/managedServices.ts';
let published:Promise<Map<string,ServiceCopy>>|undefined;
async function loadPublished() {
 const map=new Map<string,ServiceCopy>();
 const enabled=import.meta.env.SERVICE_ADMIN_CONTENT_ENABLED ?? process.env.SERVICE_ADMIN_CONTENT_ENABLED;
 if (enabled!=='true') return map;
 const host=import.meta.env.PUBLIC_SUPABASE_URL, apikey=import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
 if(!host||!apikey) throw Error('Service content database configuration missing');
 const url=new URL('/rest/v1/service_page_content',host);
 url.search='select=path,published&published=not.is.null';
 const result=await fetch(url,{headers:{apikey},signal:AbortSignal.timeout(12000)});
 if(!result.ok) throw Error('Cannot read published service content: '+result.status);
 const rows=await result.json();
 if(!Array.isArray(rows)) throw Error('Invalid service content response');
 for(const {path,published:copy} of rows){
  if(!managedServiceByPath.has(path)||!isServiceCopy(copy)||map.has(path)) throw Error('Invalid service content snapshot for '+path);
  map.set(path,copy);
 }
 return map;
}
export async function getPublishedServiceContent(path:string) {
 if (!managedServiceByPath.has(path)) return undefined;
 return (await (published??=loadPublished())).get(path);
}
