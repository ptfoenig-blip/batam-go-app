import {layoutPreview,layoutRpc} from '../../lib/cabuci-layout-server-v1521b2';
import {validLayout} from '../../lib/cabuci-layout-v1521b2';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(req:Request){
 const no={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
 if(!layoutPreview(req))return Response.json({ok:false},{status:404,headers:no});
 const d=await layoutRpc('public');if(d.ok!==true||!validLayout(d.config))return Response.json({ok:false},{status:503,headers:no});
 return Response.json({ok:true,config:d.config},{headers:{...no,'Cache-Control':'public, max-age=15, s-maxage=30'}});
}
