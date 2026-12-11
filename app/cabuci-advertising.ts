// Shared contract: no secrets, no database client.
export const FORMATS = ["top", "strip", "tile", "feature", "portrait", "compact"] as const;
export const THEMES = ["aqua", "sunset", "violet", "ocean", "rose"] as const;
export const PLACEMENTS = ["auto", "early", "middle", "late"] as const;
export const TARGETS = ["semua", "properti", "otomotif", "elektronik", "perkakas", "lainnya", "sell", "radar", "favorites", "spotlight"] as const;
export type CommercialSliderConfig = {version:string; count:number; autoplay:boolean; seconds:number; demo?:boolean};
export type Campaign = {
  slider?: CommercialSliderConfig;
  id: string; format: typeof FORMATS[number]; theme: typeof THEMES[number]; placement: typeof PLACEMENTS[number];
  title: string; description: string; cta: string; target: typeof TARGETS[number]; priority: number;
  enabled: boolean; archived: boolean; starts_at: string | null; ends_at: string | null;
  updated_at: string; image_hash: string | null;
  audience_district?: DistrictTarget; audience_category?: CategoryTarget; frequency_cap?: number;
};
// V12.7: contextual targeting; no GPS or inferred user profile.
export const DISTRICT_TARGETS = ["all","batam-kota","batu-aji","batu-ampar","belakang-padang","bengkong","bulang","galang","lubuk-baja","nongsa","sagulung","sei-beduk","sekupang"] as const;
export const CATEGORY_TARGETS = ["all","properti","otomotif","elektronik","perkakas","lainnya"] as const;
export type DistrictTarget = typeof DISTRICT_TARGETS[number];
export type CategoryTarget = typeof CATEGORY_TARGETS[number];
export const DISTRICT_LABELS: Record<DistrictTarget,string> = {all:"Semua Batam","batam-kota":"Batam Kota","batu-aji":"Batu Aji","batu-ampar":"Batu Ampar","belakang-padang":"Belakang Padang",bengkong:"Bengkong",bulang:"Bulang",galang:"Galang","lubuk-baja":"Lubuk Baja",nongsa:"Nongsa",sagulung:"Sagulung","sei-beduk":"Sei Beduk",sekupang:"Sekupang"};
export type AdContext = { district: DistrictTarget | "unknown"; category: CategoryTarget | "unknown" };
export function adContext(district:string,category:string): AdContext {
 let d=district.trim().toLowerCase().replace(/\s+/g,"-");
 if(d==="semua-batam"||d==="semua"||d==="all")d="all";
 if(d==="sungai-beduk"||d==="sei.-beduk"||d==="sei-beduk")d="sei-beduk";
 const c=category==="semua"?"all":category;
 return {district:DISTRICT_TARGETS.includes(d as DistrictTarget)?d as DistrictTarget:"unknown",category:CATEGORY_TARGETS.includes(c as CategoryTarget)?c as CategoryTarget:"unknown"};
}
export function matchesAudience(c:Pick<Campaign,"audience_district"|"audience_category">,ctx:AdContext) {
 return (!c.audience_district||c.audience_district==="all"||c.audience_district===ctx.district)&&(!c.audience_category||c.audience_category==="all"||c.audience_category===ctx.category);
}
export function audienceWeight(c:Pick<Campaign,"audience_district"|"audience_category">):number {
 return 1+Number(Boolean(c.audience_district&&c.audience_district!=="all"))*.5+Number(Boolean(c.audience_category&&c.audience_category!=="all"))*.5;
}
export function validAudience(c:Partial<Campaign>) {
 return (c.audience_district===undefined||DISTRICT_TARGETS.includes(c.audience_district))&&(c.audience_category===undefined||CATEGORY_TARGETS.includes(c.audience_category))&&(c.frequency_cap===undefined||(Number.isInteger(c.frequency_cap)&&c.frequency_cap>=0&&c.frequency_cap<=20));
}
export const MAX_IMAGE_BYTES = 240_000;
export const MAX_CAMPAIGNS = 100;
export const CAMPAIGN_FIELDS = "id,format,theme,placement,title,description,cta,target,priority,enabled,archived,starts_at,ends_at,updated_at,image_hash";
export const TARGETING_FIELDS = CAMPAIGN_FIELDS + ",audience_district,audience_category,frequency_cap";
export function activeCampaign(c: Pick<Campaign,"enabled"|"archived"|"starts_at"|"ends_at">, now = Date.now()) {
  return c.enabled && !c.archived && (!c.starts_at || Date.parse(c.starts_at) <= now) && (!c.ends_at || Date.parse(c.ends_at) > now);
}
export function campaignImage(c: Campaign) { return c.image_hash ? `/api/cabuci-ads?image=${encodeURIComponent(c.id)}&v=${encodeURIComponent(c.updated_at)}` : ""; }
export function validCommercialSlider(v:unknown):v is CommercialSliderConfig {
 if(!v||typeof v!=="object")return false;const x=v as CommercialSliderConfig;
 return typeof x.version==="string"&&/^[a-f0-9-]{36}$/i.test(x.version)&&Number.isInteger(x.count)&&x.count>=2&&x.count<=4&&typeof x.autoplay==="boolean"&&Number.isInteger(x.seconds)&&x.seconds>=3&&x.seconds<=15&&(x.demo===undefined||x.demo===true);
}
export function validCampaign(v: unknown): v is Campaign {
  if (!v || typeof v !== "object") return false;
  const c = v as Campaign;
  return (c.slider===undefined||validCommercialSlider(c.slider)) && validAudience(c) && typeof c.id === "string" && FORMATS.includes(c.format) && THEMES.includes(c.theme) && PLACEMENTS.includes(c.placement) && TARGETS.includes(c.target) && typeof c.title === "string" && typeof c.description === "string" && typeof c.cta === "string" && Number.isInteger(c.priority) && typeof c.enabled === "boolean" && typeof c.archived === "boolean" && typeof c.updated_at === "string" && (c.image_hash === null || typeof c.image_hash === "string") && (c.starts_at === null || typeof c.starts_at === "string") && (c.ends_at === null || typeof c.ends_at === "string");
}

// V12.4: bounded, editable five-slot allocation. Priority 0 is house;
// 1–80 regular, 81–100 premium. These are delivery classes, not payment verification.
export type SlotPolicy = { premium: number; regular: number; internal: number };
export const DEFAULT_SLOT_POLICY: Readonly<SlotPolicy> = Object.freeze({premium:3,regular:1,internal:1});
export const SLOT_POLICY_FIELDS = "premium,regular,internal,updated_at";
export function validSlotPolicy(v: unknown): v is SlotPolicy {
  if (!v || typeof v !== "object") return false;
  const s = v as SlotPolicy;
  return [s.premium,s.regular,s.internal].every(n=>Number.isInteger(n)&&n>=1&&n<=3) && s.premium+s.regular+s.internal===5;
}
export function campaignTier(priority:number): keyof SlotPolicy {
  return priority===0 ? "internal" : priority>=81 ? "premium" : "regular";
}
// Weighted sampling without replacement, using a caller-provided seeded RNG.
// Same priority = same probability within the eligible pool, not a guaranteed impression.
export function chooseCampaigns<T extends {id:string;priority:number;relevanceWeight?:number}>(items:readonly T[], count:number, random:()=>number, policy?:Readonly<SlotPolicy>):T[] {
  const available = [...new Map(items.map(item=>[item.id,item])).values()];
  const selected:T[] = [];
  const limit=Math.max(0,Math.min(5,Math.floor(count),available.length));
  const take=(tier?:keyof SlotPolicy)=>{
    const pool=available.filter(item=>tier===undefined||campaignTier(item.priority)===tier);
    if(!pool.length)return;
    const weight=(item:T)=>(1+Math.max(0,Math.min(100,item.priority))/20)*Math.max(1,Math.min(2,item.relevanceWeight??1));
    let draw=random()*pool.reduce((total,item)=>total+weight(item),0);
    let picked=pool[pool.length-1];
    for(const item of pool){draw-=weight(item);if(draw<0){picked=item;break;}}
    selected.push(picked);available.splice(available.findIndex(item=>item.id===picked.id),1);
  };
  if(policy && limit){
    const quota=validSlotPolicy(policy)?policy:DEFAULT_SLOT_POLICY;
    const slots:(keyof SlotPolicy)[]=[];
    for(const tier of ["premium","regular","internal"] as const)for(let i=0;i<quota[tier];i++)slots.push(tier);
    // For shorter feeds, select an unbiased subset of the five quota slots.
    for(let i=slots.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[slots[i],slots[j]]=[slots[j],slots[i]];}
    for(const tier of slots.slice(0,limit))take(tier);
  }
  // Reallocate unused slots to eligible campaigns without duplication.
  while(selected.length<limit)take();
  for(let i=selected.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[selected[i],selected[j]]=[selected[j],selected[i]];}
  return selected;
}
