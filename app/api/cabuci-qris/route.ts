import {handle} from '../../lib/qris-j28'
export const runtime='nodejs'
export const maxDuration=60
export function POST(req:Request){return handle(req,false)}
