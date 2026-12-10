// Fixed staff module permissions. Unknown operations fail closed.
type Session={status:number;seat?:number;role?:string;grants?:string[]};
const rights:Record<string,Record<string,readonly string[]>>={
 wanted:{wanted:['queue','decide']},chat:{chat:['queue','detail','review']},
 popup:{ads:['popup_list','popup_policy','popup_reorder','popup_save','popup_archive','popup_media_upload','popup_media_preview','popup_media_remove','popup_toggle','popup_analytics_report']},
 business:{business:['list','page_v15212','advertiser','package','contract','status','payment','void','link','unlink']},
 analytics:{ads:['analytics_report','popup_analytics_report']},reports:{reports:['catalog','report']}
};
export function v151Authorize(s:Session,b:Record<string,unknown>):boolean{
 if(s.status!==200||!Number.isInteger(s.seat)||typeof s.role!=='string')return false;
 if(s.seat===1)return s.role==='super_admin';
 if(Number(s.seat)<2||Number(s.seat)>5||s.role==='super_admin'||!Array.isArray(s.grants)||!s.grants.every(x=>Object.prototype.hasOwnProperty.call(rights,x)))return false;
 if(b.action==='session')return Object.keys(b).length===1;
 if(b.action!=='module'||typeof b.module!=='string'||!b.body||typeof b.body!=='object'||Array.isArray(b.body))return false;
 const module=b.module,op=(b.body as Record<string,unknown>).action;
 return typeof op==='string'&&s.grants.some(g=>Object.prototype.hasOwnProperty.call(rights[g],module)&&rights[g][module].includes(op));
}
