import type { NextRequest } from 'next/server';
import { getAiTeacher, postAiTeacher } from '../../../src/server/ai-teacher-handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET() {
  return getAiTeacher();
}

export async function POST(request: NextRequest) {
  return postAiTeacher(request);
}
