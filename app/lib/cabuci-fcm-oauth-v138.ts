// CABUCI preview-only FCM OAuth cache. No credentials in logs or client responses.
import {createPrivateKey,createSign,createHash} from 'node:crypto';
const PROJECT='cabuci-202627';
const EMAIL='cabuci-push-preview@cabuci-202627.iam.gserviceaccount.com';
const TOKEN_URL='https://oauth2.googleapis.com/token';
const b64=(x:unknown)=>Buffer.from(JSON.stringify(x)).toString('base64url');
type Entry={token:string;until:number;fingerprint:string};
let cached:Entry|undefined;
let pending:{fingerprint:string;task:Promise<Entry>}|undefined;
async function exchange(raw:string,fingerprint:string):Promise<Entry>{
 const started=Date.now();
 const c=JSON.parse(raw);if(c.type!=='service_account'||c.project_id!==PROJECT||c.client_email!==EMAIL||c.token_uri!==TOKEN_URL||typeof c.private_key!=='string')throw Error('credential');
 const key=createPrivateKey(c.private_key);if(key.asymmetricKeyType!=='rsa')throw Error('credential');
 const now=Math.floor(Date.now()/1000),unsigned=b64({alg:'RS256',typ:'JWT'})+'.'+b64({iss:EMAIL,scope:'https://www.googleapis.com/auth/firebase.messaging',aud:TOKEN_URL,iat:now,exp:now+600});
 const assertion=unsigned+'.'+createSign('RSA-SHA256').update(unsigned).end().sign(key).toString('base64url');
 const oauth=await fetch(TOKEN_URL,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!oauth.ok){await oauth.body?.cancel();throw Error('oauth');}
 const a=await oauth.json();if(typeof a.access_token!=='string'||String(a.token_type).toLowerCase()!=='bearer')throw Error('oauth');
 const ttl=typeof a.expires_in==='number'&&Number.isFinite(a.expires_in)?Math.max(0,Math.min(3600,a.expires_in)-60):0;
 return {token:a.access_token,until:started+ttl*1000,fingerprint};
}
export async function cabuciFcmAccessToken():Promise<string>{
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging')throw Error('scope');
 const raw=process.env.CABUCI_FCM_SERVICE_ACCOUNT_JSON;if(!raw||raw.length>20000)throw Error('credential');
 const fingerprint=createHash('sha256').update(raw).digest('hex');
 if(cached?.fingerprint===fingerprint&&cached.until>Date.now())return cached.token;
 if(pending?.fingerprint===fingerprint)return (await pending.task).token;
 const task=exchange(raw,fingerprint);pending={fingerprint,task};
 try{const entry=await task;if(pending?.task===task)cached=entry;return entry.token;}
 finally{if(pending?.task===task)pending=undefined;}
}
export function invalidateCabuciFcmAccessToken(token:string){if(cached?.token===token)cached=undefined;}
