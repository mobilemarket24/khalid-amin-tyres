// Private enquiry worksheet. Only structured, non-contact fields may be entered.
const required = ["ref","kind","spec","qty","stage","quoteAed","wonAed","followUp","optOut","loss","version"];
const optional = ["slug","lang"];
const keys = [...required,...optional];
const stages = ["new","qualified","quoted","won","lost"];
const services = ["alignment","balancing","mobile","battery","service"];
const reasons = ["price","stock","timing","no_reply","other"];
const timestamp = value => typeof value === "string" && Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString() === value;
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const amount = value => value===null || (typeof value==="number" && value>0 && value<=999999.99 &&
  Math.round(value*100)/100===value);
const fils = value => Math.round((value??0)*100);
const closed = lead => lead.stage==="won" || lead.stage==="lost";
const tyre = /^(?:HL|LT|P)?[1-3]\d{2}\/\d{2}Z?R(?:1\d|2\d)$/i;
const rim = /^(?:1\d|2\d)(?:[X×]\d{1,2}(?:\.\d)?)?$/i;
const specKey = value => value.toUpperCase().replace("ZR","R").replace("×","X");
export function sameSpec(kind,spec,listed) {
  if(!spec)return true;
  const wanted=specKey(spec), actual=specKey(listed);
  return wanted===actual || (kind==="rim" && actual.startsWith(wanted+"X"));
}

function dubaiMinute(value) {
  if(typeof value!=="string" || !/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(value))return false;
  const ms=Date.parse(value+":00+04:00");
  // A round trip also rejects dates like 30 February normalized by Date.parse.
  return Number.isFinite(ms) && new Date(ms+4*3600000).toISOString().slice(0,16)===value;
}

export function readLead(input,city) {
  if(!record(input) || !required.every(k=>Object.hasOwn(input,k)) ||
    Object.keys(input).some(k=>!keys.includes(k)))throw Error("fields");
  const {ref,kind,qty,stage,quoteAed,wonAed,optOut,loss,version,lang="en",slug=""}=input;
  const refPattern=city==="dubai"?/^DU-\d{3,6}$/:/^SH-\d{3,6}$/;
  if(!["dubai","sharjah"].includes(city) || typeof ref!=="string" || !refPattern.test(ref) ||
     !["tyre","rim",...services].includes(kind) || !["en","ar"].includes(lang) ||
     !Number.isSafeInteger(qty) || qty<1 || qty>99 ||
     !Number.isSafeInteger(version) || version<0 || version>=Number.MAX_SAFE_INTEGER ||
     !stages.includes(stage) || typeof optOut!=="boolean")throw Error("identity");
  if(typeof slug!=="string" || (slug && (!/^[a-z0-9-]{1,200}$/.test(slug) || services.includes(kind))) ||
     typeof input.spec!=="string" || (input.spec && (kind==="tyre" ? !tyre.test(input.spec)
       : kind!=="rim" || !rim.test(input.spec))))throw Error("product");
  if(!amount(quoteAed) || !amount(wonAed) || (stage==="quoted" && quoteAed===null) ||
     (stage==="won")!==(wonAed!==null) ||
     (stage==="lost" ? !reasons.includes(loss) : loss!==""))throw Error("outcome");
  if(input.followUp!=="" && !dubaiMinute(input.followUp))throw Error("time");
  return {ref,kind,spec:input.spec.toUpperCase(),qty,stage,quoteAed,wonAed,
    followUp:optOut||closed(input)?"":input.followUp,optOut,loss,version,slug,lang};
}

// Never return unexpected fields from storage. A bad record blocks writes instead
// of silently replacing the worksheet with an empty one.
export function readSheet(data,city) {
  if(!record(data) || data.city!==city || !Array.isArray(data.rows))throw Error("invalid sheet");
  const seen=new Set();
  return data.rows.map(row=>{
    const {createdAt,updatedAt,title,...entry}=row;
    const lead=readLead(entry,city);
    if(!timestamp(createdAt) || !timestamp(updatedAt) || !lead.version || seen.has(lead.ref) ||
       typeof title!=="string" || title.length>190 || Boolean(lead.slug)!==Boolean(title))
      throw Error("invalid row");
    seen.add(lead.ref);
    return {...lead,title,createdAt,updatedAt};
  });
}

export function report(city,rows,now) {
  const summary={open:0,high:0,due:0,won:0,lost:0,wonAed:0,openQuoteAed:0,optedOut:0};
  const leads=rows.map(entry=>{
    const open=!closed(entry);
    const due=Boolean(open && !entry.optOut && entry.followUp && Date.parse(entry.followUp+":00+04:00")<=now);
    const high=open&&!entry.optOut&&(due || ["qualified","quoted"].includes(entry.stage));
    const priority=entry.optOut?"blocked":!open?"closed":high?"high":"normal";
    if(entry.optOut)summary.optedOut++;
    if(open){
      summary.open++;
      summary.openQuoteAed+=fils(entry.quoteAed);
    }else {
      summary[entry.stage]++;
      summary.wonAed+=fils(entry.wonAed);
    }
    if(high)summary.high++;
    if(due)summary.due++;
    return {...entry,priority,due};
  }).sort((a,b)=>Number(b.due)-Number(a.due) || Number(b.priority==="high")-Number(a.priority==="high") ||
    (a.due?a.followUp.localeCompare(b.followUp):0) || b.updatedAt.localeCompare(a.updatedAt));
  summary.openQuoteAed/=100;
  summary.wonAed/=100;
  return {city,asOf:new Date(now).toISOString(),leads,summary};
}
