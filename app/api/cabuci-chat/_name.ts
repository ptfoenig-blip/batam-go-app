import { screenChatText } from './_privacy';
function legacyName(value:unknown){
  if(typeof value!=='string')return null;
  const s=value.normalize('NFKC').trim().replace(/ +/g,' ');
  if(!/^[\p{L}][\p{L}\p{M} '’\-]{1,31}$/u.test(s)||!screenChatText(s).ok)return null;
  const key=s.toLowerCase().replace(/[^a-z]/g,'');
  if(/cabuci|admin|moderator|customerservice|official|support|helpdesk/.test(key))return null;
  return s;
}

// Keep previously accepted, stored names readable even if a write rule changes.
export function storedName(v:unknown){
  return displayName(v)??legacyName(v);
}
export function nameCheck(value:unknown):{name:string|null;error:string}{
  const bad=(error:string)=>({name:null,error});
  if(typeof value!=="string"||value.length>256||/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(value))
    return bad("Gunakan nama tanpa karakter tersembunyi.");
  const s=value.normalize("NFKC").trim().replace(/ +/g," ")
    .replace(/[٠-٩۰-۹०-९]/gu,c=>String(c.charCodeAt(0)-(c<"۰"?0x660:c<"०"?0x6f0:0x966)));
  if(Array.from(s).length<2||Array.from(s).length>32)return bad("Gunakan 2–32 karakter.");
  if(!/\p{L}/u.test(s))return bad("Sertakan minimal satu huruf.");
  if(!/^(?:\p{L}\p{M}*|[0-9 ._'’-])+$/u.test(s))return bad("Gunakan huruf, angka, spasi, titik, garis bawah, apostrof atau tanda hubung.");
  if(s.replace(/[^0-9]/g,"").length>6)return bad("Gunakan maksimal 6 angka dalam nama.");
  const plain=s.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase();
  const compact=plain.replace(/[^a-z0-9]/g,"");
  const mapped=compact.replace(/[0134578]/g,c=>({"0":"o","1":"i","3":"e","4":"a","5":"s","7":"t","8":"b"} as Record<string,string>)[c]);
  const reserved=/cabuci|admin|moderator|customerservice|official|support|helpdesk/;
  if(reserved.test(compact.replace(/[0-9]/g,""))||reserved.test(mapped)||/^anggota [0-9a-f]{7}$/.test(plain))
    return bad("Pilih nama pribadi atau toko tanpa sebutan resmi CABUCI.");
  const link=plain.replace(/\b(?:dot|titik)\b/g,".").replace(/\s*\.\s*/g,".");
  if(!screenChatText(s).ok||!screenChatText(plain.replace(/[_'’-]/g," ")).ok||
    /(?:^|[^a-z])www\.|\.(?:com|net|org|id|io|app|me|co|info|biz|xyz|ly|dev|link|site|online|shop|store|ai|uk|sg|my|tv|cc|top|tech|pro|asia|cloud|vip|live|page|us|in|au|eu|de|fr|hk|cn|jp|ru|ph|vn|th|gg|click|space|world|digital|market|today|fun|icu|one|trade|work)(?![a-z0-9-])/.test(link)||
    /(?:whatsapp|telegram|^(?:wa|ig|telp|kontak|hubungi)[0-9])/.test(compact))
    return bad("Jangan cantumkan kontak, tautan, atau data pribadi.");
  return {name:s,error:""};
}
export function displayName(value:unknown){return nameCheck(value).name;}
