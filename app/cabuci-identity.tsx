"use client";
import {useState,useEffect,useRef,type ReactNode,type FormEvent} from "react";
import {displayName,nameCheck} from "./api/cabuci-chat/_name";
import Image from "next/image";

const api="/api/cabuci-profile";
const blue="rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50";
const soft="rounded-xl bg-sky-50 px-3 py-2 text-sm font-semibold text-sky-800 disabled:opacity-50";
type Card={name:string|null;alias:string;joined:string;avatar:string|null};
function joined(month:string){
 if(!/^\d{4}-\d{2}$/.test(month))return "";
 return "Bergabung "+new Date(month+"-01T12:00:00Z").toLocaleDateString("id-ID",{year:"numeric",month:"long",timeZone:"Asia/Jakarta"});
}
export function Avatar({id,name,size=42}:{id?:string|null;name:string;size?:number}){
 const [failed,fail]=useState("");
 const initials=name.trim().split(/\s+/).slice(0,2).map(word=>Array.from(word)[0]).join("").toUpperCase();
 return <span aria-hidden="true" className="grid shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-teal-500 to-blue-700 font-bold text-white" style={{width:size,height:size,fontSize:size*.36}}>
   {id&&failed!==id?<Image unoptimized width={size} height={size} src={api+"?mode=image&id="+encodeURIComponent(id)} className="h-full w-full object-cover" alt="" onError={()=>fail(id)}/>:initials||"?"}
 </span>;
}
// Consume once on the destination screen after the OTP modal unmounts.
let handoff:{account:string;card:Card;until:number}|undefined;
async function identity(account:string,signal:AbortSignal,name?:string):Promise<Card>{
 const last=handoff;handoff=undefined;
 if(name===undefined&&last?.account===account&&last.until>performance.now())return last.card;
 const r=await fetch("/api/cabuci-chat",{method:"POST",cache:"no-store",signal,headers:{"Content-Type":"application/json"},
   body:JSON.stringify({action:name===undefined?"my_name":"save_name",account,name})});
 const d=await r.json();
 if(!r.ok||!d.ok||typeof d.alias!=="string")throw Error(r.status===400?"Gunakan nama panggilan atau toko tanpa kontak atau sebutan admin.":"Profil belum dapat dimuat. Coba lagi.");
 return d;
}
function crop(el:HTMLImageElement,canvas:HTMLCanvasElement,z:number,x:number,y:number){
 const side=Math.min(el.naturalWidth,el.naturalHeight)/z;
 const ctx=canvas.getContext("2d")!;
 ctx.fillStyle="#fff";ctx.fillRect(0,0,512,512);
 ctx.drawImage(el,(el.naturalWidth-side)*x/100,(el.naturalHeight-side)*y/100,side,side,0,0,512,512);
}
function ProfileCamera({onPhoto,onClose}:{onPhoto:(file:File)=>void;onClose:()=>void}){
 const video=useRef<HTMLVideoElement>(null);
 const stream=useRef<MediaStream|null>(null);
 const [facing,setFacing]=useState<"user"|"environment">("user");
 const [ready,setReady]=useState(false);
 const [error,setError]=useState("");
 const [retry,setRetry]=useState(0);
 const [capturing,setCapturing]=useState(false);
 const active=useRef(false);

 useEffect(()=>{
   let cancelled=false;
   active.current=true;
   setReady(false);
   setError("");
   async function start(){
     try{
       if(!navigator.mediaDevices?.getUserMedia)
         throw Error("Kamera tidak didukung pada perangkat ini.");
       const media=await navigator.mediaDevices.getUserMedia({
         audio:false,
         video:{
           facingMode:{ideal:facing},
           width:{ideal:1280},
           height:{ideal:1280}
         }
       });
       if(cancelled){
         media.getTracks().forEach(t=>t.stop());
         return;
       }
       stream.current=media;
       if(video.current){
         video.current.srcObject=media;
         await video.current.play();
         if(!cancelled)setReady(true);
       }
     }catch(e){
       if(cancelled)return;
       stream.current?.getTracks().forEach(t=>t.stop());
       stream.current=null;
       const name=e instanceof Error?e.name:"";
       setError(name==="NotAllowedError"
         ?"Izinkan akses kamera pada pengaturan perangkat."
         :name==="NotFoundError"
         ?"Kamera tidak ditemukan."
         :name==="NotReadableError"
         ?"Kamera sedang digunakan atau tidak dapat diakses."
         :"Kamera belum dapat dibuka. Coba lagi.");
     }
   }
   void start();
   return ()=>{
     cancelled=true;
     active.current=false;
     stream.current?.getTracks().forEach(t=>t.stop());
     stream.current=null;
   };
 },[facing,retry]);

 async function take(){
   const v=video.current;
   if(!v||!ready||capturing||!v.videoWidth||!v.videoHeight)return;
   setCapturing(true);
   try{
     const c=document.createElement("canvas");
     const scale=Math.min(1,896/Math.max(v.videoWidth,v.videoHeight));
     c.width=Math.max(1,Math.round(v.videoWidth*scale));
     c.height=Math.max(1,Math.round(v.videoHeight*scale));
     const ctx=c.getContext("2d");
     if(!ctx)throw Error("Foto tidak dapat diproses.");
     ctx.drawImage(v,0,0,c.width,c.height);
     const blob=await new Promise<Blob|null>(resolve=>c.toBlob(resolve,"image/jpeg",.86));
     if(!blob)throw Error("Foto tidak dapat diproses.");
     if(active.current){
       onPhoto(new File([blob],"profile-camera.jpg",{type:"image/jpeg"}));
     }
   }catch(e){
     if(active.current)setError("Foto belum dapat diambil. Coba lagi.");
   }finally{
     if(active.current)setCapturing(false);
   }
 }

 return <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
   <div className="flex items-center justify-between">
     <strong className="text-sm">Ambil foto profil</strong>
     <button type="button" className={soft} onClick={onClose}>Tutup</button>
   </div>
   <video ref={video} autoPlay muted playsInline
     aria-label="Pratinjau kamera"
     className="aspect-square w-full rounded-xl bg-slate-900 object-contain"/>
   {!ready&&!error&&<p role="status" className="text-sm">Membuka kamera...</p>}
   {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
   <div className="flex flex-wrap justify-center gap-2">
     <button type="button" className={soft} disabled={capturing}
       onClick={()=>setFacing(f=>f==="user"?"environment":"user")}>Ganti kamera</button>
     <button type="button" className={blue} disabled={!ready||capturing}
       onClick={()=>void take()}>Ambil foto</button>
     {error&&<button type="button" className={soft}
       onClick={()=>setRetry(n=>n+1)}>Coba lagi</button>}
   </div>
 </div>;
}
export type RegistrationDraft={name:string;gender:string;photo:Blob|null};
type BeforeOtp={processing:(value:boolean)=>void;disabled:boolean;send:(draft:RegistrationDraft)=>Promise<void>};
export function RegistrationFields(props:BeforeOtp){
 return <PhotoEditor before={props} account="" card={{name:null,avatar:null,alias:"",joined:""}} reload={()=>{}} change={()=>{}}/>;
}
function PhotoEditor({account,card,change,reload,finish,before}:{before?:BeforeOtp;finish?:(d:Card)=>void;account:string;card:Card;change:(id:string|null)=>void;reload:()=>void}){
 const [src,setSrc]=useState(""),[zoom,Z]=useState(1),[x,X]=useState(50),[y,Y]=useState(50);
 const [busy,setBusy]=useState(false),[ready,setReady]=useState(false),[message,msg]=useState("");
 const [confirm,setConfirm]=useState(false);
 const canvas=useRef<HTMLCanvasElement>(null),image=useRef<HTMLImageElement|null>(null);
 const lock=useRef(false);
 const [name,setName]=useState(""),[gender,setGender]=useState(""),[initials,setInitials]=useState(true);
 const [slow,setSlow]=useState(false);
 useEffect(()=>{
   if(!busy)return;
   const t=setTimeout(()=>setSlow(true),2000);
   return ()=>clearTimeout(t);
 },[busy]);
 const [cameraOpen,setCameraOpen]=useState(false);
 useEffect(()=>{
   if(!src)return;
   const el=new window.Image();image.current=el;
   el.onload=()=>{if(el.naturalWidth*el.naturalHeight>40000000){msg("Resolusi foto terlalu besar.");setSrc("");return;}setReady(true);};
   el.onerror=()=>{msg("Foto tidak dapat dibaca.");setSrc("");};el.src=src;
   return ()=>{el.onload=el.onerror=null;URL.revokeObjectURL(src);image.current=null;};
 },[src]);
 useEffect(()=>{if(ready&&canvas.current&&image.current)crop(image.current,canvas.current,zoom,x,y);},[ready,zoom,x,y,src]);
 function choose(file?:File){
   if(!file||busy)return;
   if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>12000000){msg("Pilih JPEG, PNG atau WebP hingga 12 MB.");return;}
   setInitials(false);msg("");setReady(false);Z(1);X(50);Y(50);setConfirm(false);setSrc(URL.createObjectURL(file));
 }
 async function save(remove:boolean){
   if(lock.current)return;
   lock.current=true;before?.processing(true);setBusy(true);setSlow(false);msg("");
   const started=performance.now();
   try{
     let body:Blob|null=null;
     if(!remove&&!((finish||before)&&initials)){
       const c=canvas.current;if(!ready||!c||!image.current)throw Error("Pilih foto terlebih dahulu.");
       crop(image.current,c,zoom,x,y);
       body=await new Promise<Blob|null>(resolve=>c.toBlob(resolve,"image/jpeg",.86));
       if(!body)throw Error("Foto tidak dapat diproses.");
     }
     if(before){
       const valid=displayName(name);
       if(!valid||!gender||before.disabled)return;
       await before.send({name:valid,gender,photo:body});return;
     }
     const sent=performance.now();
     const r=await fetch(api,{method:"POST",body,headers:{"Content-Type":"image/jpeg","X-Profile-Account":account,
       "X-Avatar-Version":card.avatar||"",...(finish?{"X-Profile-Name":encodeURIComponent(name.trim()),"X-Profile-Gender":gender}:{}),
       "X-Avatar-Action":finish?(initials?"register-initials":"register-photo"):remove?"remove":"replace"},signal:AbortSignal.timeout(60000)});
     const d=await r.json();
     if(!r.ok||!d.ok)throw Error(d.error||"Periksa kembali profil.");
     if(finish){
       if(!d.name||!d.alias||(!initials&&!d.avatar))throw Error("Periksa kembali profil.");
       try{performance.measure("cabuci.profile.encode",{start:started,end:sent});
       performance.measure("cabuci.profile.request",{start:sent,end:performance.now()});}catch{/* Optional timing only. */}
       finish(d);return;
     }
     change(d.avatar);setSrc("");setConfirm(false);
     msg(d.cleanup===false?"Profil diperbarui. Pembersihan file lama belum terkonfirmasi.":remove?"Foto dihapus.":"Foto tersimpan.");
   }catch(e){msg(e instanceof Error&&e.name==="Error"?e.message:"Koneksi terganggu. Periksa profil atau coba lagi.");}
   finally{lock.current=false;before?.processing(false);setBusy(false);}
 }
 function picker(){
   return <label className={soft+" relative cursor-pointer focus-within:ring-2"}>{card.avatar?"Ganti foto":"Pilih foto"}
     <input type="file" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" accept="image/jpeg,image/png,image/webp" disabled={busy}
       onChange={e=>{choose(e.target.files?.[0]);e.target.value="";}}/>
   </label>;
 }
 return <div className="space-y-3">
   {(finish||before)&&<div className="space-y-3">
     <div className="flex items-center gap-3">
       <Avatar name={name.trim()||"?"} size={54}/>
       <div><h3 className="font-extrabold">Lengkapi profil</h3>
       <p className="text-xs text-slate-600">Nama dan avatar terlihat di chat dan iklan.</p></div>
     </div>
     <label className="block text-sm font-semibold">Nama pengguna
       <input autoComplete="nickname" disabled={busy} required minLength={2} maxLength={64} value={name} onChange={e=>setName(e.target.value)}
        className="mt-1 block w-full rounded-xl border border-slate-200 p-3 text-base" placeholder="Contoh: Batam88"/>
     </label>
     {(!name.trim()||displayName(name))&&<p className="text-xs text-slate-500">2–32 karakter, minimal 1 huruf dan maksimal 6 angka.</p>}
     {name.trim()&&!displayName(name)&&<p className="text-xs text-red-700">{nameCheck(name).error}</p>}
     <label className="block text-sm font-semibold">Gender
       <select required value={gender} disabled={busy} onChange={e=>setGender(e.target.value)} className="mt-1 block w-full rounded-xl border border-slate-200 bg-white p-3">
        <option value="">Pilih gender</option><option value="male">Laki-laki</option><option value="female">Perempuan</option>
       </select>
     </label>
     <p className="text-xs text-slate-500">Gender hanya untuk akun Anda.</p>
     <h4 className="text-sm font-semibold">Foto atau avatar</h4>
   </div>}
   <div className="flex flex-wrap gap-2">
      {(finish||before)&&!cameraOpen&&<button className={initials?blue:soft} type="button" aria-pressed={initials} disabled={busy}
       onClick={()=>{setSrc("");setReady(false);setInitials(true);msg("");}}>Inisial</button>}
      {!cameraOpen&&picker()}
      {!cameraOpen&&<button type="button" className={soft} disabled={busy}
        onClick={()=>{setSrc("");setInitials(true);setConfirm(false);msg("");setCameraOpen(true);}}>Kamera</button>}
     {card.avatar&&!src&&!confirm&&!cameraOpen&&<button className="px-2 text-sm font-semibold text-red-700" type="button" disabled={busy} onClick={()=>setConfirm(true)}>Hapus foto</button>}
   </div>
   {cameraOpen&&<ProfileCamera
      onClose={()=>setCameraOpen(false)}
      onPhoto={file=>{setCameraOpen(false);choose(file);}}/>}
    {src&&<div className="space-y-2 rounded-2xl bg-slate-50 p-3">
     <canvas ref={canvas} aria-label="Pratinjau foto profil" width="512" height="512" className="mx-auto aspect-square w-48 max-w-full rounded-full bg-white"/>
     {([["Zoom",1,3,.01,zoom,Z],["Geser horizontal",0,100,1,x,X],["Geser vertikal",0,100,1,y,Y]] as const).map(([label,min,max,step,value,set])=>
       <label className="block text-xs font-semibold" key={label}>{label}<input type="range" min={min} max={max} step={step} value={value} disabled={busy} className="block w-full accent-blue-600" onChange={e=>set(Number(e.target.value))}/></label>)}
   </div>}
   {confirm&&<p className="text-sm">Hapus foto dan gunakan inisial nama?</p>}
   {before&&!cameraOpen&&<button type="button" disabled={busy||before.disabled||!displayName(name)||!gender||!(initials||src&&ready)}
     onClick={()=>void save(false)} className={blue+" w-full"}>{busy?"Meminta kode…":"Lanjutkan"}</button>}
   {finish&&!cameraOpen&&<button type="button" disabled={busy||!displayName(name)||!gender||!(initials||src&&ready)} onClick={()=>void save(false)} className={blue+" w-full"}>
     {busy?(slow?"Masih menyimpan…":"Menyimpan…"):"Simpan & lanjutkan"}</button>}
   {!finish&&!before&&(src||confirm)&&<div className="flex gap-2"><button type="button" className={blue} disabled={busy||!!src&&!ready} onClick={()=>void save(confirm)}>{busy?"Memproses…":confirm?"Ya, hapus":"Simpan foto"}</button>
     <button type="button" className={soft} disabled={busy} onClick={()=>{setSrc("");setConfirm(false);msg("");}}>Batal</button></div>}
   {message&&<p role="status" className="text-sm">{message} {!before&&<button type="button" className="text-blue-700" onClick={reload}>Muat ulang</button>}</p>}
 </div>;
}
function CompleteRegistration({account,draft,done,reload,edit}:{account:string;draft:RegistrationDraft;done:(d:Card)=>void;reload:()=>void;edit:()=>void}){
 const [error,fail]=useState("");
 const [attempt,retry]=useState(0);
 useEffect(()=>{
   const c=new AbortController();
   const timer=setTimeout(async()=>{
     try{
       const r=await fetch(api,{method:"POST",body:draft.photo,headers:{"Content-Type":"image/jpeg","X-Profile-Account":account,
         "X-Profile-Name":encodeURIComponent(draft.name),"X-Profile-Gender":draft.gender,
         "X-Avatar-Action":draft.photo?"register-photo":"register-initials"},signal:c.signal});
       const d=await r.json();
       if(!r.ok||!d.ok||!d.name||!d.alias||(draft.photo&&!d.avatar)){
         if(!c.signal.aborted)fail(d.error||"Profil belum tersimpan.");return;
       }
       if(!c.signal.aborted)done(d);
     }catch{if(!c.signal.aborted)fail("Koneksi terganggu. Periksa profil atau coba lagi.");}
   },0);
   const timeout=setTimeout(()=>{c.abort();fail("Periksa apakah profil sudah tersimpan.");},60000);
   return ()=>{clearTimeout(timeout);clearTimeout(timer);c.abort();};
 },[account,draft,done,attempt]);
 return error?<div className="space-y-2"><p role="alert">{error}</p>
   <button className={blue} onClick={()=>{fail("");retry(n=>n+1);}}>Coba lagi</button>{" "}
   <button className={soft} onClick={reload}>Periksa profil</button>{" "}
   <button className={soft} onClick={edit}>Ubah profil</button></div>:<p role="status">Menyimpan profil…</p>;
}
export function Identity({account,children,onReady,afterOtp,draft}:{draft?:RegistrationDraft;afterOtp?:boolean;account:string;children?:ReactNode;onReady?:()=>void}){
 const [card,setCard]=useState<Card|null>(null),[value,text]=useState(""),[edit,editing]=useState(false);
 const [error,report]=useState(""),[busy,loading]=useState(false),[attempt,retry]=useState(0);
 const [manual,setManual]=useState(false);
 const saving=useRef<AbortController|null>(null);
 useEffect(()=>{
   const c=new AbortController();report("");setCard(null);
   identity(account,c.signal).then(d=>{if(!c.signal.aborted){setCard(d);text(d.name||"");editing(!d.name);}}).catch(e=>{if(!c.signal.aborted)report(e.message);});
   return ()=>{c.abort();saving.current?.abort();};
 },[account,attempt]);
 const callback=useRef(onReady);callback.current=onReady;
 useEffect(()=>{
   if(!card?.name)return;
   if(afterOtp)handoff={account,card,until:performance.now()+3500};
   callback.current?.();
 },[account,afterOtp,card]);
 function reload(){retry(n=>n+1);}
 async function save(e:FormEvent){
   e.preventDefault();if(saving.current||!displayName(value))return;
   const c=new AbortController();saving.current=c;loading(true);report("");
   try{const d=await identity(account,c.signal,value);if(!c.signal.aborted){setCard(d);text(d.name||"");editing(false);}}
   catch(e){if(!c.signal.aborted)report(e instanceof Error?e.message:"Coba lagi.");}
   finally{saving.current=null;loading(false);}
 }
 if(!card)return <p className="rounded-xl bg-white p-4 text-sm" role="status">{error||"Memuat profil…"} {error&&<button type="button" className={soft} onClick={reload}>Coba lagi</button>}</p>;
 if(!card.name&&draft&&!manual)return <CompleteRegistration account={account} draft={draft} done={setCard} reload={reload} edit={()=>setManual(true)}/>;
 if(!card.name)return <section className="rounded-2xl bg-white p-3"><PhotoEditor account={account} card={card} reload={reload} change={()=>{}} finish={d=>{setCard(d);text(d.name||"");editing(false);}}/></section>;
 if(card.name&&(children!==undefined||onReady))return <>{children}</>;
 return <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
   <div className="flex items-center gap-3">
     <Avatar id={card.avatar} size={68} name={card.name||card.alias}/>
     <div className="min-w-0 flex-1"><h3 className="break-words font-extrabold">{card.name||"Lengkapi profil"}</h3>
       <p className="text-xs text-slate-500">{joined(card.joined)}</p>
       {card.name&&!edit&&<button type="button" className="py-1 text-sm font-bold text-blue-700" onClick={()=>editing(true)}>Ubah nama</button>}
     </div>
   </div>
   <p className="text-xs leading-5 text-slate-600">Nama dan foto terlihat di chat dan iklan tayang. Foto opsional. Gunakan nama panggilan atau toko tanpa kontak pribadi.</p>
   {edit?<form onSubmit={save} className="space-y-2">
     <label className="text-sm font-semibold">Nama tampilan<input required className="mt-1 block w-full rounded-xl border border-slate-200 p-3" placeholder="Contoh: Toko 99" minLength={2} maxLength={64} disabled={busy} value={value} onChange={e=>text(e.target.value)}/></label>
     <p className="text-xs text-slate-500">2–32 karakter, minimal 1 huruf dan maksimal 6 angka.</p>
     {value.trim()&&!displayName(value)&&<p role="alert" className="text-xs text-red-700">{nameCheck(value).error}</p>}
     {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
     <button type="submit" className={blue} disabled={busy||!displayName(value)}>{busy?"Menyimpan…":"Simpan nama"}</button>
     {card.name&&<button type="button" className={soft+" ml-2"} disabled={busy} onClick={()=>{text(card.name||"");editing(false);report("");}}>Batal</button>}
   </form>:<PhotoEditor account={account} card={card} reload={reload} change={avatar=>setCard({...card,avatar})}/>}
 </section>;
}
type Ad={id:string;title:string;price:number};
export function SellerCard({listing}:{listing:string}){
 const [data,set]=useState<Card|null>(null),[offset,page]=useState<number|null>(null),[items,rows]=useState<Ad[]>([]);
 const [loading,busy]=useState(false),[error,fail]=useState(false);
 useEffect(()=>{
   const c=new AbortController();busy(true);fail(false);rows([]);
   fetch(api+"?id="+listing+"&mode="+(offset===null?"seller":"list&offset="+offset),{cache:"no-store",signal:c.signal})
    .then(async r=>{if(!r.ok)throw Error();const d=await r.json();if(!c.signal.aborted){set(d);rows(d.items);}})
    .catch(()=>{if(!c.signal.aborted)fail(true);}).finally(()=>{if(!c.signal.aborted)busy(false);});
   return ()=>c.abort();
 },[listing,offset]);
 if(!data)return null;
 return <section className="space-y-2 rounded-2xl border border-slate-200 p-3">
   <button type="button" className="flex w-full items-center gap-3 text-left" aria-expanded={offset!==null} onClick={()=>page(offset===null?0:null)}>
     <Avatar name={data.name||data.alias} id={data.avatar}/>
     <span className="min-w-0 flex-1"><bdi className="block truncate text-sm font-bold">{data.name}</bdi><span className="text-xs text-slate-500">Penjual · {joined(data.joined)}</span></span>
     <span className="text-xs font-bold text-blue-700">{offset===null?"Lihat profil":"Tutup"}</span>
   </button>
   {offset!==null&&<div className="space-y-2 border-t border-slate-100 pt-2">
     <h4 className="text-sm font-bold">Iklan tayang</h4>
     {loading?"Memuat…":error?"Iklan belum dapat dimuat.":!items.length?"Tidak ada iklan lainnya.":items.map(i=><a className="flex gap-2 text-sm" key={i.id} href={"/?listing="+encodeURIComponent(i.id)}>
       <span className="min-w-0 flex-1 truncate">{i.title}</span><strong className="text-blue-700">Rp {i.price.toLocaleString("id-ID")}</strong></a>)}
     {offset>0&&<button type="button" className={soft} onClick={()=>page(offset-9)}>Sebelumnya</button>}
     {items.length===9&&<button type="button" className={soft} onClick={()=>page(offset+9)}>Berikutnya</button>}
   </div>}
 </section>;
}
