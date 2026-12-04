'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircle } from 'lucide-react';
import { profileAssets } from '../../../assets/assetRegistry';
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
      aria-label={signingOut ? 'Signing out' : 'Sign out of nerdlyy.tech'}
    >
      {signingOut
        ? <LoaderCircle aria-hidden="true" className="profileSignOutIcon profileSignOutSpinner" />
        : <img src={profileAssets.icons.logout} alt="" aria-hidden="true" className="profileSignOutIcon" />}
      <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
    </button>
  );
}
