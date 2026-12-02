import { NextResponse } from 'next/server';
import { getTurnstileConfiguration } from '../../../../../src/server/turnstile';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function GET() {
  const configuration = getTurnstileConfiguration();
  return NextResponse.json(
    {
      enabled: configuration.enabled,
      misconfigured: configuration.misconfigured,
    },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
