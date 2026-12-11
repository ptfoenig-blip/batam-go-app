// Bounded ISO BMFF metadata inspection for private staging drafts only.
// This checks the container/track headers; it is not a full bitstream decoder.
type Box={type:string;start:number;end:number};
export function inspectCabuciMp4(b:Buffer,maxMs:number){
 const fail=()=>{throw new Error('MP4 tidak valid atau tidak didukung. Gunakan MP4 H.264 non-fragmented, maks. 1280 px dan 15 detik.');};
 if(b.length<32||b.length>500000||!Number.isInteger(maxMs)||maxMs<1||maxMs>15000)fail();
 let budget=0;
 const boxes=(start:number,end:number):Box[]=>{const out:Box[]=[];while(start<end){if(++budget>3000||end-start<8)fail();const size=b.readUInt32BE(start),type=b.toString('ascii',start+4,start+8);if(size<8||size>end-start)fail();out.push({type,start:start+8,end:start+size});start+=size;}return out;};
 const one=(list:Box[],type:string):Box=>{const a=list.filter(x=>x.type===type);if(a.length!==1)fail();return a[0]!;};
 const children=(x:Box)=>boxes(x.start,x.end);
 const need=(x:Box,n:number)=>{if(x.end-x.start<n)fail();};
 const duration=(x:Box)=>{need(x,20);const v=b[x.start];let scale:number,ticks:number;if(v===0){scale=b.readUInt32BE(x.start+12);ticks=b.readUInt32BE(x.start+16);}else if(v===1){need(x,32);scale=b.readUInt32BE(x.start+20);ticks=Number(b.readBigUInt64BE(x.start+24));}else return fail();const ms=Math.ceil(ticks/scale*1000);if(!scale||!Number.isSafeInteger(ticks)||!Number.isSafeInteger(ms)||ms<1||ms>maxMs)fail();return ms;};
 const top=boxes(0,b.length),ftyp=one(top,'ftyp'),moov=one(top,'moov');need(ftyp,8);
 if(top[0]?.type!=='ftyp'||!['isom','iso2','mp41','mp42','avc1','iso4','iso5','iso6','M4V '].includes(b.toString('ascii',ftyp.start,ftyp.start+4))||top.some(x=>x.type==='moof')||!top.some(x=>x.type==='mdat'&&x.end>x.start))fail();
 const mc=children(moov);if(mc.some(x=>x.type==='mvex'))fail();const movieMs=duration(one(mc,'mvhd'));if(movieMs===undefined)return fail();
 const tracks=mc.filter(x=>x.type==='trak');if(tracks.length<1||tracks.length>2)fail();
 let video=0,audio=0,width=0,height=0,ms=movieMs;
 for(const track of tracks){const tc=children(track),mdia=children(one(tc,'mdia')),hdlr=one(mdia,'hdlr');need(hdlr,12);const type=b.toString('ascii',hdlr.start+8,hdlr.start+12);const trackMs=duration(one(mdia,'mdhd'));if(trackMs===undefined)return fail();ms=Math.max(ms,trackMs);
 const stbl=children(one(children(one(mdia,'minf')),'stbl')),stsd=one(stbl,'stsd');need(stsd,8);if(b.readUInt32BE(stsd.start+4)!==1)fail();const entries=boxes(stsd.start+8,stsd.end);if(entries.length!==1)fail();const entry=entries[0]!;
 const stts=one(stbl,'stts');need(stts,8);const n=b.readUInt32BE(stts.start+4);if(n<1||n>2000||stts.end-stts.start!==8+8*n)fail();let samples=0,ticks=0;for(let i=0;i<n;i++){const p=stts.start+8+8*i,c=b.readUInt32BE(p),d=b.readUInt32BE(p+4);if(!c||!d)fail();samples+=c;ticks+=c*d;}
 const mdhd=one(mdia,'mdhd'),scale=b.readUInt32BE(mdhd.start+(b[mdhd.start]===1?20:12));if(!Number.isSafeInteger(ticks)||Math.ceil(ticks/scale*1000)>maxMs||samples>100000)fail();
 if(type==='vide'){if(++video!==1||entry.type!=='avc1')fail();need(entry,78);width=b.readUInt16BE(entry.start+24);height=b.readUInt16BE(entry.start+26);if(width<1||height<1||width>1280||height>1280||samples>1800)fail();const cfg=one(boxes(entry.start+78,entry.end),'avcC');need(cfg,7);if(b[cfg.start]!==1)fail();}
 else if(type==='soun'){if(++audio!==1||entry.type!=='mp4a')fail();need(entry,28);}else fail();
 }
 if(video!==1)return fail();return {width,height,duration_ms:ms};
}
