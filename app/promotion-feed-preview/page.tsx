import { notFound } from 'next/navigation';
import Preview from './preview';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};
export default function Page(){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging')notFound();
 return <Preview/>;
}
