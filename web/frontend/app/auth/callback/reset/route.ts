import type { NextRequest } from 'next/server';
import { handleAuthCallback } from '../../../../src/lib/auth/callback-handler';

export function GET(request: NextRequest) {
  return handleAuthCallback(request, '/reset-password');
}
