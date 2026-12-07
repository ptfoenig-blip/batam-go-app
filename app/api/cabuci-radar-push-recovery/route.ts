// Preview-only scheduler endpoint. Separate secret; never use a user session.
import {timingSafeEqual} from 'node:crypto';
import {cabuciRecoverRadarPush} from '../../lib/cabuci-radar-push-v139';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
const ORIGIN='https://batam-go-app-git-staging-batam-go.vercel.app';
const reply=(body:object,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function POST(req:Request){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging'||new URL(req.url).origin!==ORIGIN)return reply({ok:false},404);
 const key=process.env.CABUCI_PUSH_RECOVERY_SECRET?.trim();
 if(!key||!(/^[a-f0-9]{64}$/.test(key)))return reply({ok:false,reason:'not_configured'},503);
 const expected=Buffer.from('Bearer '+key),provided=Buffer.from(req.headers.get('authorization')??'');
 if(provided.length!==expected.length||!timingSafeEqual(provided,expected))return reply({ok:false},403);
 try{const claimed=await cabuciRecoverRadarPush();return reply({ok:true,revision:'V13.9_RADAR_PUSH_RECOVERY',scope:'preview',claimed});}
 catch{return reply({ok:false,reason:'recovery_unavailable'},503);}
}
