'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, LoaderCircle } from 'lucide-react';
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
    <button
      className="profileSignOutButton"
      type="button"
      onClick={signOut}
      disabled={signingOut}
      aria-label={signingOut ? 'Signing out' : 'Sign out of Nerdlyy'}
    >
      {signingOut
        ? <LoaderCircle aria-hidden="true" className="profileSignOutIcon profileSignOutSpinner" />
        : <LogOut aria-hidden="true" className="profileSignOutIcon" />}
      <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
    </button>
  );
}
