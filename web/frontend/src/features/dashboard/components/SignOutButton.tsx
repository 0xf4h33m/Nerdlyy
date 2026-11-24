'use client';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '../../../lib/supabase/browser';

export function SignOutButton() {
  const router = useRouter();
  const signOut = async () => {
    await createSupabaseBrowserClient().auth.signOut();
    router.replace('/');
    router.refresh();
  };
  return <button type="button" onClick={signOut}>Sign out</button>;
}
