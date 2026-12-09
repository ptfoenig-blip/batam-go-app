// CABUCI V15.1 STEP03D1 — preliminary server RBAC, secondary accounts remain disabled.
// Unknown role, invalid seat and unlisted secondary operations fail closed.
type Session={status:number;seat?:number;role?:string};
const rights:Readonly<Record<string,Readonly<Record<string,readonly string[]>>>>={
 operations:{wanted:['queue','decide']},
 support:{chat:['queue','detail','review']},
 commercial:{ads:['popup_list','popup_policy','popup_reorder','popup_save','popup_archive','popup_media_upload','popup_media_preview','popup_media_remove','popup_toggle','popup_analytics_report'],business:['list','advertiser','package','contract','status','payment','void','link','unlink']},
 management:{reports:['catalog','report'],ads:['analytics_report','popup_analytics_report']}
};
const own=(obj:object,key:string)=>Object.prototype.hasOwnProperty.call(obj,key);
export function v151Authorize(s:Session,b:Record<string,unknown>):boolean{
 if(s.status!==200||!Number.isInteger(s.seat)||typeof s.role!=='string')return false;
 if(s.seat===1)return s.role==='super_admin'; // Existing downstream validation still applies.
 if(Number(s.seat)<2||Number(s.seat)>5||!own(rights,s.role))return false;
 if(b.action==='session')return Object.keys(b).length===1;
 if(b.action!=='module'||typeof b.module!=='string'||!own(rights[s.role],b.module))return false;
 if(!b.body||typeof b.body!=='object'||Array.isArray(b.body))return false;
 const op=(b.body as Record<string,unknown>).action;
 return typeof op==='string'&&rights[s.role][b.module].includes(op);
}
