import {notFound} from 'next/navigation';
import FreshTest from './fresh-test';
export const dynamic='force-dynamic';
export default function Page(){if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging')notFound();return <FreshTest/>;}
