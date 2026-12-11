import { notFound } from 'next/navigation';
import CheckoutTest from './checkout-test';
export const dynamic = 'force-dynamic';
export default function Page(){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='staging')notFound();
 return <CheckoutTest/>;
}
