'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '../../../lib/supabase/browser';

export function SignOutButton() {
  const [signingOut, setSigningOut] = useState(false);
  const router = useRouter();

  const signOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await createSupabaseBrowserClient().auth.signOut();
    } catch {
      // Clear local navigation state even if the network call fails.
    }
    router.replace('/');
    router.refresh();
  };

  return (
    <button type="button" onClick={signOut} disabled={signingOut}>
      {signingOut ? 'Signing out…' : 'Sign out'}
    </button>
  );
}
