"use client";
import {useEffect,useRef,useState} from 'react';
import {prepare} from './media-prepare-v16c5';
export type LocalArtwork={src:string;mime:string;name:string;bytes:number;width:number;height:number;duration:number|null;fit:'contain'|'cover';x:number;y:number;play:boolean};
export function PreviewArtwork({art,fallback}:{art?:LocalArtwork;fallback:string}){
 const style={width:'100%',height:'100%',display:'block',objectFit:art?.fit??'contain',objectPosition:art?`${art.x}% ${art.y}%`:'50% 50%'} as const;
 if(art?.mime==='video/mp4')return <video key={art.src.slice(-64)+':'+art.play} src={art.src} style={style} muted playsInline loop autoPlay={art.play} preload="metadata" aria-label="Video simulasi"/>;
 return <img src={art?.src??fallback} alt={art?'Materi uji lokal':'Contoh iklan'} style={style}/>;
}
async function dimensions(src:string,mime:string):Promise<{width:number;height:number;duration:number|null}>{
 return new Promise((resolve,reject)=>{
  const fail=()=>finish(Error('Media tidak dapat dibaca. Gunakan format yang didukung.'));
  const el=mime==='video/mp4'?document.createElement('video'):new Image();
  const timer=window.setTimeout(fail,12000);let done=false;
  function finish(error?:Error,result?:{width:number;height:number;duration:number|null}){if(done)return;done=true;window.clearTimeout(timer);el.onerror=null;el.onload=null;if(el instanceof HTMLVideoElement){el.onloadedmetadata=null;el.removeAttribute('src');el.load();}else el.removeAttribute('src');if(error)reject(error);else if(result)resolve(result);}
  el.onerror=fail;
  if(el instanceof HTMLVideoElement){el.preload='metadata';el.onloadedmetadata=()=>finish(undefined,{width:el.videoWidth,height:el.videoHeight,duration:el.duration});}
  else el.onload=()=>finish(undefined,{width:el.naturalWidth,height:el.naturalHeight,duration:null});
  el.src=src;
 });
}
export default function LocalMediaPanel({art,onChange,onChoose,placement}:{art:LocalArtwork|null;onChange:(a:LocalArtwork|null)=>void;onChoose:(s:'opening'|'floating')=>void;placement:'opening'|'floating'}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');const lock=useRef(false),generation=useRef(0);
 useEffect(()=>()=>{generation.current++;},[]);
 async function load(file:File){if(lock.current)return;lock.current=true;const ticket=++generation.current;setBusy(true);setError('');try{
  const {mime,media}=await prepare(file);if(!['image/jpeg','image/png','image/webp','image/gif','video/mp4'].includes(mime)||!media||!/^([A-Za-z0-9+/]+={0,2})$/.test(media))throw Error('Format media tidak valid.');
  const bytes=media.length*3/4-(media.endsWith('==')?2:media.endsWith('=')?1:0),src=`data:${mime};base64,${media}`;
  const d=await dimensions(src,mime);if(!d.width||!d.height||Math.max(d.width,d.height)>1280)throw Error('Sisi media hasil persiapan maksimal 1280 px.');if(d.duration!==null&&(!Number.isFinite(d.duration)||d.duration<=0||d.duration>15))throw Error('Durasi video maksimal 15 detik.');
  if(ticket===generation.current)onChange({src,mime,name:file.name,bytes,...d,fit:'contain',x:50,y:50,play:false});
 }catch(e){if(ticket===generation.current)setError(e instanceof Error?e.message:'Media gagal disiapkan.');}finally{lock.current=false;if(ticket===generation.current)setBusy(false);}}
 const change=(patch:Partial<LocalArtwork>)=>{if(art)onChange({...art,...patch});};
 return <section className="c16-section"><h3>Uji materi multimedia</h3><p className="c16-muted">File lokal saja. Tidak diunggah, tidak disimpan ke draf layout, dan tidak ditayangkan. Pilih penempatan untuk melihat proporsi sebenarnya.</p><div className="c16-choice" style={{margin:'10px 0'}}>{(['opening','floating'] as const).map(s=><button key={s} type="button" className="c16-tool" aria-pressed={placement===s} onClick={()=>onChoose(s)}>{s==='opening'?'Opening · 4:5':'Floating · 1:1'}</button>)}</div><label style={{display:'grid',gap:6}}>Pilih / ganti file<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4" disabled={busy} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void load(f);}}/></label><p className="c16-muted" style={{marginTop:6}}>JPG/PNG dipersiapkan ke JPEG ≤60 KB. GIF/WebP ≤250 KB; MP4 ≤500 KB, 15 detik. Validasi akhir tetap di editor campaign.</p>{busy&&<p role="status">Menyiapkan media…</p>}{error&&<p role="alert" className="c16-error">{error}</p>}{art&&<div style={{display:'grid',gap:10,marginTop:12}}><p style={{overflowWrap:'anywhere'}}><strong>{art.name}</strong><br/>{art.width} × {art.height} px · {(art.bytes/1000).toFixed(1)} KB{art.duration!==null?' · '+art.duration.toFixed(1)+' detik':''}</p><div className="c16-choice" role="group" aria-label="Proporsi media">{(['contain','cover'] as const).map(f=><button type="button" key={f} className="c16-tool" aria-pressed={art.fit===f} disabled={busy} onClick={()=>change({fit:f})}>{f==='contain'?'Utuh':'Isi bingkai'}</button>)}</div>{art.fit==='cover'&&<>{(['x','y'] as const).map(k=><label key={k}>{k==='x'?'Posisi horizontal':'Posisi vertikal'}: {art[k]}%<input style={{width:'100%'}} type="range" min={0} max={100} value={art[k]} disabled={busy} onChange={e=>change({[k]:Number(e.target.value)})}/></label>)}</>}{art.mime==='video/mp4'&&<button className="c16-tool" type="button" disabled={busy} onClick={()=>change({play:!art.play})}>{art.play?'Hentikan video':'Putar video tanpa suara'}</button>}<p className="c16-muted">Posisi dan crop hanya simulasi visual; file hasil persiapan tidak dipotong. GIF/Animated WebP bergerak otomatis selama ditampilkan.</p><a className="c16-tool" href={art.src} download={'cabuci-media.'+(({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','video/mp4':'mp4'} as Record<string,string>)[art.mime]??'bin')}>Unduh file hasil persiapan</a><button className="c16-tool" type="button" disabled={busy} onClick={()=>{onChange(null);setError('');}}>Hapus dari preview</button></div>}<div style={{marginTop:14,borderTop:'1px solid #dce5f1',paddingTop:10}}><h3>Media campaign existing</h3><p className="c16-muted">Buka editor campaign pada tab baru untuk menyimpan, mengurutkan media dan mengelola publikasi dengan akses existing.</p><div className="c16-choice" style={{marginTop:8}}>{([{id:'opening-ads',label:'Opening Ads'},{id:'floating-ads',label:'Floating Ads'},{id:'campaigns',label:'Iklan Feed'}]).map(t=><a key={t.id} className="c16-tool" href={'/admin?tab='+t.id} target="_blank" rel="noopener noreferrer">{t.label} ↗</a>)}</div></div></section>;
}
