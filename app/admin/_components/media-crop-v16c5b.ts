// Browser-only, static image crop. Never flatten GIF/WebP or video.
export type CroppedPhoto={mime:'image/jpeg';media:string;width:number;height:number;bytes:number};
export function cropGeometry(width:number,height:number,targetW:number,targetH:number,x:number,y:number){
 if(![width,height,targetW,targetH].every(n=>Number.isSafeInteger(n)&&n>0)||targetW>1280||targetH>1280||![x,y].every(n=>Number.isFinite(n)&&n>=0&&n<=100))throw Error('Ukuran atau posisi crop tidak valid.');
 const ratio=targetW/targetH,sw=Math.min(width,height*ratio),sh=Math.min(height,width/ratio);
 return {sx:(width-sw)*x/100,sy:(height-sh)*y/100,sw,sh};
}
export async function cropPhoto(blob:Blob,targetW:number,targetH:number,x:number,y:number):Promise<CroppedPhoto>{
 if(!['image/jpeg','image/png'].includes(blob.type)||blob.size<1||blob.size>12*1024*1024)throw Error('Crop permanen hanya untuk foto JPG/PNG maksimal 12 MiB.');
 const url=URL.createObjectURL(blob);
 try{
  const img=new Image();img.src=url;await img.decode();
  const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h||w*h>50000000)throw Error('Resolusi foto tidak didukung.');
  const g=cropGeometry(w,h,targetW,targetH,x,y);let a=targetW,b=targetH;while(b){const t=a%b;a=b;b=t;}
  const rw=targetW/a,rh=targetH/a,largest=Math.floor(Math.min(g.sw/rw,g.sh/rh,a));
  if(largest<1)throw Error('Foto terlalu kecil untuk rasio ini.');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw Error('Crop tidak tersedia.');
  for(const factor of [1,.85,.7,.55,.4,.3]){
   const units=Math.max(1,Math.floor(largest*factor));canvas.width=rw*units;canvas.height=rh*units;
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,g.sx,g.sy,g.sw,g.sh,0,0,canvas.width,canvas.height);
   for(const q of [.9,.8,.7,.6,.48]){
    const result=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',q));
    if(!result||result.size>60000||result.type!=='image/jpeg')continue;
    const media=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=()=>reject(Error('Foto gagal dibaca.'));r.readAsDataURL(result);});
    return {mime:'image/jpeg',media,width:canvas.width,height:canvas.height,bytes:result.size};
   }
  }
  throw Error('Foto crop tidak dapat dikompresi ke 60 KB.');
 }finally{URL.revokeObjectURL(url);}
}
