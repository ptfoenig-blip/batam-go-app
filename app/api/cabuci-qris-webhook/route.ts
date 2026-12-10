import {pilotWebhook} from '../../lib/cabuci-qris-pilot-v1521c2';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function POST(req:Request){return pilotWebhook(req);}
