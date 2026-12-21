import { screenChatText } from './_privacy';
export function displayName(value:unknown){
  if(typeof value!=='string')return null;
  const s=value.normalize('NFKC').trim().replace(/ +/g,' ');
  if(!/^[\p{L}][\p{L}\p{M} '’\-]{1,31}$/u.test(s)||!screenChatText(s).ok)return null;
  const key=s.toLowerCase().replace(/[^a-z]/g,'');
  if(/cabuci|admin|moderator|customerservice|official|support|helpdesk/.test(key))return null;
  return s;
}
