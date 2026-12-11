import {notFound} from 'next/navigation';
import QrisTest from './qris-test';
export const dynamic='force-dynamic';
export default function Page(){if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging')notFound();return <QrisTest/>;}
