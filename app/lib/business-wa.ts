export function businessWA(v:unknown):string{
 if(typeof v!=="string"||v.length>25||!/^\+?[0-9 ()-]+$/.test(v.trim()))return "";
 const clean=v.trim().replace(/[ ()-]/g,"").replace(/^08/,"+628").replace(/^62/,"+62");
 if(clean.startsWith("+62"))return /^\+628[1-9]\d{7,10}$/.test(clean)?clean:"";
 return /^\+[1-9]\d{7,14}$/.test(clean)?clean:"";
}
