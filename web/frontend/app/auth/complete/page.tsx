import type { Metadata } from 'next';
import { AuthComplete } from '../../../src/components/auth/AuthComplete';

export const metadata: Metadata = { title: 'Signing you in' };
export const dynamic = 'force-dynamic';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; mode?: string }>;
}) {
  const query = await searchParams;
  return <AuthComplete nextPath={query.next ?? '/classroom'} mode={query.mode} />;
}
