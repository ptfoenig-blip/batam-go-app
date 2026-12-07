// CABUCI V13.8 server-only OAuth credential preflight. No delivery or token disclosure.
import {createSign,createPrivateKey} from 'node:crypto';
const PROJECT='cabuci-202627';
const EMAIL='cabuci-push-preview@cabuci-202627.iam.gserviceaccount.com';
const TOKEN_URL='https://oauth2.googleapis.com/token';
const encode=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString('base64url');
export async function cabuciFcmCredentialPreflight(){
 const result={revision:'V13.8_FCM_CREDENTIAL_PREFLIGHT',scope:'preview',project_id:PROJECT,credential_configured:false,oauth_verified:false,external_delivery_active:false};
 try{
  const raw=process.env.CABUCI_FCM_SERVICE_ACCOUNT_JSON;
  if(!raw||raw.length>20000)return {...result,reason:'SECRET_MISSING'};
  const c=JSON.parse(raw);
  if(c?.type!=='service_account'||c.project_id!==PROJECT||c.client_email!==EMAIL||c.token_uri!==TOKEN_URL||typeof c.private_key!=='string')return {...result,reason:'CREDENTIAL_MISMATCH'};
  const key=createPrivateKey(c.private_key);
  if(key.asymmetricKeyType!=='rsa')return {...result,reason:'INVALID_KEY'};
  result.credential_configured=true;
  const now=Math.floor(Date.now()/1000);
  const unsigned=encode({alg:'RS256',typ:'JWT'})+'.'+encode({iss:EMAIL,scope:'https://www.googleapis.com/auth/firebase.messaging',aud:TOKEN_URL,iat:now,exp:now+600});
  const signature=createSign('RSA-SHA256').update(unsigned).end().sign(key).toString('base64url');
  const response=await fetch(TOKEN_URL,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:unsigned+'.'+signature}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!response.ok){await response.body?.cancel();return {...result,reason:'OAUTH_REJECTED',provider_status:response.status};}
  const d=await response.json();
  if(typeof d?.access_token!=='string'||!d.access_token||String(d.token_type).toLowerCase()!=='bearer')return {...result,reason:'OAUTH_INVALID_RESPONSE'};
  return {...result,oauth_verified:true,reason:'OK'};
 }catch{return {...result,reason:'CREDENTIAL_OR_CONNECTION_ERROR'};}
}
