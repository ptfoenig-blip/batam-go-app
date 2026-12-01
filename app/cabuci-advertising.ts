// Shared contract: no secrets, no database client.
export const FORMATS = ["top", "strip", "tile", "feature", "portrait", "compact"] as const;
export const THEMES = ["aqua", "sunset", "violet", "ocean", "rose"] as const;
export const PLACEMENTS = ["auto", "early", "middle", "late"] as const;
export const TARGETS = ["semua", "properti", "otomotif", "elektronik", "perkakas", "lainnya", "sell", "radar", "favorites", "spotlight"] as const;
export type Campaign = {
  id: string; format: typeof FORMATS[number]; theme: typeof THEMES[number]; placement: typeof PLACEMENTS[number];
  title: string; description: string; cta: string; target: typeof TARGETS[number]; priority: number;
  enabled: boolean; archived: boolean; starts_at: string | null; ends_at: string | null;
  updated_at: string; image_hash: string | null;
};
export const MAX_IMAGE_BYTES = 240_000;
export const MAX_CAMPAIGNS = 100;
export const CAMPAIGN_FIELDS = "id,format,theme,placement,title,description,cta,target,priority,enabled,archived,starts_at,ends_at,updated_at,image_hash";
export function activeCampaign(c: Pick<Campaign,"enabled"|"archived"|"starts_at"|"ends_at">, now = Date.now()) {
  return c.enabled && !c.archived && (!c.starts_at || Date.parse(c.starts_at) <= now) && (!c.ends_at || Date.parse(c.ends_at) > now);
}
export function campaignImage(c: Campaign) { return c.image_hash ? `/api/cabuci-ads?image=${encodeURIComponent(c.id)}&v=${encodeURIComponent(c.updated_at)}` : ""; }
export function validCampaign(v: unknown): v is Campaign {
  if (!v || typeof v !== "object") return false;
  const c = v as Campaign;
  return typeof c.id === "string" && FORMATS.includes(c.format) && THEMES.includes(c.theme) && PLACEMENTS.includes(c.placement) && TARGETS.includes(c.target) && typeof c.title === "string" && typeof c.description === "string" && typeof c.cta === "string" && Number.isInteger(c.priority) && typeof c.enabled === "boolean" && typeof c.archived === "boolean" && typeof c.updated_at === "string" && (c.image_hash === null || typeof c.image_hash === "string") && (c.starts_at === null || typeof c.starts_at === "string") && (c.ends_at === null || typeof c.ends_at === "string");
}
