export async function adminRequest(action:string,extra:Record<string,unknown>={}) {
 const r=await fetch('/api/cabuci-admin',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...extra})});
 const d=await r.json().catch(()=>({}));
 if(!r.ok){if(r.status===401&&action==='module')window.dispatchEvent(new Event('cabuci-admin-expired'));throw Object.assign(new Error(typeof d.error==='string'?d.error:`HTTP ${r.status}`),{status:r.status});}
 if(action==='module'&&d.ok===true&&((extra.module==='wanted'&&(extra.body as {action?:string}|undefined)?.action==='decide')||(extra.module==='chat'&&(extra.body as {action?:string}|undefined)?.action==='review')))window.dispatchEvent(new Event('cabuci-moderation-updated'));
 return d;
}
export function moduleRequest(module:'ads'|'business'|'reports',body:unknown){return adminRequest('module',{module,body});}
