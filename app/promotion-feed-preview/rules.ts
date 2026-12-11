export type Tier=0|1|2|3;
export type Format='regular'|'daily'|'weekly'|'monthly'|'tile'|'landscape'|'banner'|'floating'|'opening';
export const permitsSlider=(format:Format)=>format!=='regular'&&format!=='daily';
export type Listing={id:string;category:string;district:string;title:string;rank:Tier;endsAt:number;publishedAt:number;active:boolean;refunded:boolean};
export function effectiveRank(i:Listing,now:number):Tier{return i.active&&!i.refunded&&i.endsAt>now?i.rank:0;}
// Input order is the existing relevance order when searching. This is a bounded preview, not a production cursor.
export function previewRank(rows:readonly Listing[],category:string,district:string,query:string,now:number){
 const seen=new Set<string>();
 const q=query.trim().toLowerCase();
 const filtered=rows.filter(i=>i.active&&(!category||i.category===category)&&(!district||i.district===district)&&(!q||i.title.toLowerCase().includes(q))).filter(i=>{if(seen.has(i.id))throw new Error('duplicate listing');seen.add(i.id);return true;});
 return filtered.map((i,n)=>({i,n,rank:effectiveRank(i,now)})).sort((a,b)=>q?a.n-b.n:b.rank-a.rank||a.n-b.n).map(({i,rank})=>({...i,rank}));
}
