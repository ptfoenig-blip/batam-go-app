// CABUCI V15.1 STEP03D4 — presentation only; API authorization remains mandatory.
export type AdminViewRole = 'legacy'|'super_admin'|'operations'|'support'|'commercial'|'management'|'unknown';
const tabs:Record<string,readonly string[]>={
 operations:['overview','wanted-moderation'],
 support:['overview','chat-moderation'],
 commercial:['overview','popup-campaigns','analytics','business','advertisers','packages','contracts','payments','business-audit'],
 management:['overview','analytics','reports']
};
export function viewRole(d:Record<string,unknown>):AdminViewRole {
 if(d.revision==='V12.9'&&d.role===undefined&&d.seat===undefined)return 'legacy';
 if(d.scope!=='preview'||!Number.isInteger(d.seat))return 'unknown';
 if(d.seat===1&&d.role==='super_admin')return 'super_admin';
 if(Number(d.seat)>=2&&Number(d.seat)<=5&&typeof d.role==='string'&&Object.prototype.hasOwnProperty.call(tabs,d.role))return d.role as AdminViewRole;
 return 'unknown';
}
export function viewAllowed(role:AdminViewRole,id:string,scope:string,managementAvailable:boolean,grants?:string[]):boolean {
 if(['operations','support','commercial','management'].includes(role)){
  if(id==='overview')return true;
  if(!Array.isArray(grants)||scope!=='preview')return false;
  const map:Record<string,string>={'wanted-moderation':'wanted','chat-moderation':'chat','popup-campaigns':'popup',business:'business',advertisers:'business',packages:'business',contracts:'business',payments:'business','business-audit':'business',reports:'reports'};
  if(id==='analytics')return grants.includes('analytics')||grants.includes('popup');
  return Object.prototype.hasOwnProperty.call(map,id)&&grants.includes(map[id]);
 }
 if(id==='seller-promotion')return role==='super_admin'&&scope==='preview'&&managementAvailable;
 if(id==='commercial-inquiry')return role==='super_admin'&&scope==='preview'&&managementAvailable;
 if(id==='ad-rates')return role==='super_admin'&&scope==='preview'&&managementAvailable;
 if(id==='layout-studio')return role==='super_admin'&&scope==='preview'&&managementAvailable;
 if(id==='storage-management')return role==='super_admin'&&scope==='preview'&&managementAvailable;
 if(id==='admin-management')return role==='super_admin'&&managementAvailable&&scope==='preview';
 if(id==='popup-campaigns')return role==='commercial'&&scope==='preview';
 if(id==='wanted-moderation'&&scope!=='preview')return false;
 if(role==='super_admin'||role==='legacy')return ['overview','wanted-moderation','chat-moderation','campaigns','rotation','analytics','ad-audit','business','advertisers','packages','contracts','payments','business-audit','reports'].includes(id);
 return Object.prototype.hasOwnProperty.call(tabs,role)&&tabs[role].includes(id);
}
export const roleTitle:Record<AdminViewRole,string>={legacy:'Administrator',super_admin:'Super Admin',operations:'Operations Admin',support:'Support Admin',commercial:'Commercial Admin',management:'Management Admin',unknown:'Akses tidak tersedia'};
