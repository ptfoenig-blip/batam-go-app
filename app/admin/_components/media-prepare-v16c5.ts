// Shared browser-only media preparation; server validation remains mandatory.
export async function prepare(f:File):Promise<{mime:string;media:string}>{
 if(/\.3gp(p)?$/i.test(f.name)||['video/3gpp','video/3gpp2'].includes(f.type))throw Error('3GP belum dapat dikonversi di CABUCI. Gunakan MP4 H.264 untuk saat ini.');
 if(!['image/jpeg','image/png','image/webp','image/gif','video/mp4'].includes(f.type))throw Error('Gunakan JPG, PNG, WebP, GIF atau MP4 H.264.');
 if(f.size>12*1024*1024)throw Error('Maksimal file sumber 12 MiB.');
 let blob:Blob=f;
 // Preserve GIF/animated WebP as supplied; avoid silently flattening animation.
 if(f.type==='image/jpeg'||f.type==='image/png'){
  const u=URL.createObjectURL(f);
  try{const img=new Image();img.src=u;await img.decode();if(!img.width||!img.height||img.width*img.height>50000000)throw Error('Resolusi sumber terlalu besar.');
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw Error('Kompresi tidak tersedia.');let done=false;
   for(const max of [1280,1000,800,640,480]){const r=Math.min(1,max/Math.max(img.width,img.height));canvas.width=Math.max(1,Math.round(img.width*r));canvas.height=Math.max(1,Math.round(img.height*r));ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);for(const q of [.85,.72,.6,.48]){const b=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',q));if(b&&b.size<=60000){blob=b;done=true;break;}}if(done)break;}
   if(!done)throw Error('Foto tidak dapat dikompresi ke 60 KB.');
  }finally{URL.revokeObjectURL(u);}
 }else if(f.type==='video/mp4'){if(f.size>500000)throw Error('MP4 maksimal 500 KB. Kompres sebelum upload.');}
 else if(f.size>250000)throw Error('GIF/WebP maksimal 250 KB. Foto WebP statis maksimal 60 KB.');
 const media=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>{const s=String(r.result);resolve(s.slice(s.indexOf(',')+1));};r.onerror=()=>reject(Error('File gagal dibaca.'));r.readAsDataURL(blob);});
 return {mime:blob.type,media};
}
