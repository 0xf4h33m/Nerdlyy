'use client';

// Route-level error boundary. Server pages deliberately `throw` on
// infrastructure failures (dashboard/profile/admin queries); without this
// boundary those failures fell through to Next.js's default production error
// screen with no way back into the product. This keeps the learner in the app
// with a retry and never exposes error details.
import { useEffect } from 'react';

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surfaced in server logs / browser console for diagnosis; the digest lets
    // the server correlate the failure without leaking message details.
    console.error('Uncaught route error', error);
  }, [error]);

  return (
    <main
      style={{
        minHeight: '60vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
      }}
    >
      <div
        style={{
          maxWidth: 420,
          textAlign: 'center',
          display: 'grid',
          gap: '1rem',
          justifyItems: 'center',
        }}
      >
        <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Something went wrong</h1>
        <p style={{ margin: 0, opacity: 0.8 }}>
          This page could not be loaded. Your saved work is safe — try again in a
          moment.
        </p>
        <button
          type="button"
          onClick={reset}
          style={{
            padding: '0.6rem 1.4rem',
            borderRadius: 999,
            border: 'none',
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          Try again
        </button>
      </div>
    </main>
  );
}
