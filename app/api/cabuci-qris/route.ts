export const runtime='nodejs';
export const dynamic='force-dynamic';

export function POST(){
  return Response.json(
    {ok:false,code:'checkout_locked'},
    {status:403,headers:{'Cache-Control':'no-store'}}
  );
}