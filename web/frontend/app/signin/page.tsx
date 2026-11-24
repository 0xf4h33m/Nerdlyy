import type { Metadata } from 'next';
import SignInPage from '../../src/features/auth/pages/SignInPage';
export const metadata: Metadata = { title: 'Sign in' };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const query = await searchParams;
  return <SignInPage nextPath={query.next} />;
}
