import { repairs, workshopPath, type TextPair } from './dubaiWorkshop.ts';

export type ManagedService = {path:string;branch:'dubai'|'sharjah';label:TextPair};
const all: ManagedService[] = [
  {path:workshopPath,branch:'dubai',label:['Car service & repair','صيانة وإصلاح السيارات']},
  ...repairs.map(({slug,name}):ManagedService=>({path:workshopPath+slug+'/',branch:'dubai',label:name})),
  {path:'/car-battery-dubai/',branch:'dubai',label:['Car battery & replacement','بطاريات السيارات واستبدالها']},
];
const tyreServices: [string,TextPair][] = [
  ['mobile-tyre-fitting',['Mobile tyre fitting','تركيب الإطارات المتنقل']],
  ['wheel-alignment',['Wheel alignment','ضبط الزوايا']],
  ['wheel-balancing',['Wheel balancing','ترصيص العجلات']],
];
for(const branch of ['dubai','sharjah'] as const) {
  for(const [slug,label] of tyreServices) all.push({path:'/'+slug+'-'+branch+'/',branch,label});
}
export const managedServices: readonly ManagedService[] = all;
export const managedServiceByPath = new Map(managedServices.map(s=>[s.path,s]));
export type ServiceCopy = { title:TextPair; description:TextPair; note:TextPair };
export const serviceCopyFields = ['title','description','note'] as const;
export const serviceCopyCaps = {title:85,description:185,note:450} as const;
export const blankServiceCopy = (): ServiceCopy => ({title:['',''],description:['',''],note:['','']});
export function isServiceCopy(value: unknown):value is ServiceCopy {
  if (!value || typeof value!=='object' || Array.isArray(value) || Object.keys(value).length!==3) return false;
  const data=value as Record<string,unknown>;
  return serviceCopyFields.every(k=>{
    const pair=data[k];
    return Array.isArray(pair) && pair.length===2 && pair.every(line=>typeof line==='string' && Array.from(line).length <= serviceCopyCaps[k]);
  });
}
export function localServiceCopy(payload:ServiceCopy|undefined, ar:boolean) {
  const i=ar?1:0;
  return {title:payload?.title[i].trim()||'',description:payload?.description[i].trim()||'',note:payload?.note[i].trim()||''};
}
