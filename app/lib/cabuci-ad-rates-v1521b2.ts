export const RATE_KEYS=['tile','landscape','floating','opening','top'] as const;
export type RateKey=typeof RATE_KEYS[number];
export type Rates=Record<RateKey,[number|null,number|null]>;
export function validRates(v:unknown):v is Rates {
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==5)return false;
 const d=v as Rates;
 return RATE_KEYS.every(k=>Object.prototype.hasOwnProperty.call(d,k)&&Array.isArray(d[k])&&d[k].length===2&&d[k].every(n=>k==='top'&&n===null||typeof n==='number'&&Number.isSafeInteger(n)&&n>0&&n<=1000000000000));
}
// Calendar month in WIB, clamped to last day of target month.
export function campaignEnd(start:string,kind:'week'|'month'):string|null{
 const at=Date.parse(start);if(!Number.isFinite(at))return null;
 if(kind==='week')return new Date(at+7*86400000).toISOString();
 const d=new Date(at+7*3600000),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+1);
 const last=new Date(d.getTime());last.setUTCMonth(last.getUTCMonth()+1);last.setUTCDate(0);d.setUTCDate(Math.min(day,last.getUTCDate()));return new Date(d.getTime()-7*3600000).toISOString();
}
