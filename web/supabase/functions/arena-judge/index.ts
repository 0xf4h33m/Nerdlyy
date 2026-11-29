import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2';
import { challengeManifest } from './challenges.ts';

type ChallengeTest = { name?: string; stdin?: string; expect: string; match?: string; hidden?: boolean };
type ArenaChallenge = {
  id: string; difficulty: string; title: string; brief: string; starter?: string;
  hint?: string; tests: ChallengeTest[];
};
type ArenaRoomRow = {
  room_code: string; host_id: string; status: string; mode: string; difficulty: string;
  rounds: number; round_number: number; round_live: boolean; current_challenge_id: string | null;
  current_test_count: number | null; round_started_at: string | null; round_deadline_at: string | null;
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};
const encoder = new TextEncoder();
const privateChallengeBank = challengeManifest as unknown as ArenaChallenge[];

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

async function challenges(): Promise<ArenaChallenge[]> {
  return privateChallengeBank;
}

function normalise(value: string): string {
  return String(value ?? '').replace(/\r\n/g, '\n')
    .split('\n').map((line) => line.replace(/[ \t]+/g, ' ').trim()).join('\n')
    .replace(/^\n+|\n+$/g, '');
}

function lenientEquals(got: string, expected: string): boolean {
  const left = normalise(got);
  const right = normalise(expected);
  if (left === right) return true;
  if (left.includes('\n') || right.includes('\n') || !left || !right) return false;
  const numeric = /^[+-]?\d+(?:\.\d+)?$/;
  if (numeric.test(left) && numeric.test(right)) return Math.abs(Number(left) - Number(right)) < 1e-9;
  return left.toLowerCase() === right.toLowerCase();
}

function compareOutput(mode: string | undefined, gotRaw: string, expectedRaw: string): boolean {
  const got = String(gotRaw ?? '');
  const expected = String(expectedRaw ?? '');
  let strict = false;
  if (mode === 'contains') strict = got.includes(expected);
  else if (mode === 'regex') {
    try { strict = new RegExp(expected.trim()).test(got); } catch { strict = false; }
  } else if (mode === 'lines') {
    const sortLines = (value: string) => value.split('\n').map((line) => line.trim()).filter(Boolean).sort().join('\n');
    strict = sortLines(got) === sortLines(expected);
  } else {
    strict = got.replace(/\r\n/g, '\n').trim() === expected.replace(/\r\n/g, '\n').trim();
  }
  return strict || lenientEquals(got, expected);
}

function safeText(value: unknown, max = 1600): string {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

function judgeApiUrl(): string {
  const raw = Deno.env.get('JUDGE0_API_URL') || 'https://ce.judge0.com';
  const url = new URL(raw);
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Judge endpoint must use HTTPS.');
  return url.origin;
}

async function runTest(code: string, test: ChallengeTest, index: number): Promise<{
  passed: boolean; name: string; output: string; error: string;
}> {
  const url = `${judgeApiUrl()}/submissions?base64_encoded=false&wait=true`;
  const token = Deno.env.get('JUDGE0_AUTH_TOKEN');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['X-Auth-Token'] = token;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        language_id: 100,
        source_code: code,
        stdin: safeText(test.stdin, 1200),
        cpu_time_limit: 2,
        cpu_extra_time: 1,
        wall_time_limit: 5,
        memory_limit: 65_536,
        stack_limit: 65_536,
        max_file_size: 1024,
      }),
    });
    if (!res.ok) {
      const detail = safeText(await res.text(), 300);
      throw new Error(`Judge service returned HTTP ${res.status}${detail ? `: ${detail}` : ''}`);
    }
    const result = await res.json() as {
      stdout?: string | null; stderr?: string | null; compile_output?: string | null;
      status?: { id?: number; description?: string }; message?: string | null;
    };
    const executed = result.status?.id === 3;
    const output = safeText(result.stdout, 1600);
    const passed = executed && compareOutput(test.match, output, test.expect);
    const error = executed ? '' : safeText(result.status?.description || result.message || result.stderr || result.compile_output || 'Execution failed.', 500);
    return {
      passed,
      name: safeText(test.name || `Test ${index + 1}`, 80),
      output: passed || !test.hidden ? output : '',
      error: test.hidden ? '' : error,
    };
  } finally {
    clearTimeout(timeout);
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (request.method !== 'POST') return response({ error: 'Method not allowed.' }, 405);
  try {
    const raw = await request.text();
    if (encoder.encode(raw).byteLength > 24_576) return response({ error: 'Arena request is too large.' }, 413);
    let body: unknown;
    try { body = JSON.parse(raw); } catch { return response({ error: 'Invalid JSON.' }, 400); }
    if (!isObject(body) || typeof body.action !== 'string' || typeof body.code !== 'string'
      || !/^[A-Z0-9]{6}$/.test(body.code.toUpperCase())) {
      return response({ error: 'Invalid Arena command.' }, 400);
    }

    const authorization = request.headers.get('authorization') || '';
    const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
    if (!tokenMatch) return response({ error: 'Sign in to use server-judged Arena.' }, 401);

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !anonKey || !serviceKey) return response({ error: 'Arena judge is not configured.' }, 503);

    const userClient = createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      global: { headers: { Authorization: `Bearer ${tokenMatch[1]}` } },
    });
    const { data: authData, error: authError } = await userClient.auth.getUser(tokenMatch[1]);
    if (authError || !authData.user) return response({ error: 'Your session is invalid or expired.' }, 401);
    const bannedUntil = (authData.user as typeof authData.user & { banned_until?: string | null }).banned_until;
    if (bannedUntil && Date.parse(bannedUntil) > Date.now()) return response({ error: 'This account is suspended.' }, 403);

    const admin: SupabaseClient = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const code = body.code.toUpperCase();
    const { data: roomData, error: roomError } = await admin
      .from('nerdlyy_classic_arena_rooms')
      .select('room_code,host_id,status,mode,difficulty,rounds,round_number,round_live,current_challenge_id,current_test_count,round_started_at,round_deadline_at')
      .eq('room_code', code).maybeSingle();
    if (roomError) throw roomError;
    if (!roomData || roomData.status === 'closed') return response({ error: 'Arena room not found or closed.' }, 404);
    const room = roomData as ArenaRoomRow;

    const { data: membership, error: memberError } = await admin
      .from('nerdlyy_classic_arena_members')
      .select('peer_id,display_name,state')
      .eq('room_code', code).eq('user_id', authData.user.id).maybeSingle();
    if (memberError) throw memberError;
    if (!membership || membership.state !== 'active') return response({ error: 'Active room membership is required.' }, 403);

    if (body.action === 'start') {
      if (room.host_id !== authData.user.id) return response({ error: 'Only the room host can start a round.' }, 403);
      const bank = await challenges();
      const allowed = bank.filter((candidate) => candidate.difficulty === room.difficulty);
      const candidate = typeof body.challengeId === 'string'
        ? allowed.find((item) => item.id === body.challengeId)
        : allowed[Math.floor(Math.random() * allowed.length)];
      if (!candidate || !Array.isArray(candidate.tests) || candidate.tests.length < 1 || candidate.tests.length > 8) {
        return response({ error: 'No server-approved challenge is available for this room.' }, 400);
      }
      const { data, error } = await admin.rpc('start_nerdlyy_classic_arena_round', {
        p_user_id: authData.user.id,
        p_room_code: code,
        p_challenge_id: candidate.id,
        p_test_count: candidate.tests.length,
        p_reset_match: body.reset === true,
      });
      if (error) return response({ error: error.message }, 409);
      return response({ ok: true, round: (data as Record<string, unknown>)?.round, challengeId: candidate.id });
    }

    if (body.action === 'submit') {
      if (typeof body.source !== 'string' || body.source.length < 1 || body.source.length > 20_000
        || typeof body.challengeId !== 'string' || !Number.isInteger(body.round)) {
        return response({ error: 'Submission source or round details are invalid.' }, 400);
      }
      if (!room.round_live || room.current_challenge_id !== body.challengeId || room.round_number !== body.round) {
        return response({ error: 'This submission does not match the active round.' }, 409);
      }
      if (room.round_deadline_at && Date.parse(room.round_deadline_at) <= Date.now()) {
        return response({ error: 'The round deadline has passed.' }, 409);
      }
      const challenge = (await challenges()).find((item) => item.id === room.current_challenge_id);
      if (!challenge || challenge.tests.length !== room.current_test_count) {
        return response({ error: 'The private challenge test manifest is unavailable.' }, 503);
      }
      const { error: reservationError } = await admin.rpc('reserve_nerdlyy_classic_arena_judge_request', {
        p_room_code: code,
        p_user_id: authData.user.id,
        p_challenge_id: challenge.id,
        p_round: room.round_number,
      });
      if (reservationError) return response({ error: reservationError.message }, reservationError.code === '57014' ? 429 : 409);

      const source = body.source;
      const results = await Promise.all(challenge.tests.map((test, index) => runTest(source, test, index)));
      const passed = results.filter((result) => result.passed).length;
      const total = results.length;
      const { data, error } = await admin.rpc('record_nerdlyy_classic_arena_judged_submission', {
        p_room_code: code,
        p_user_id: authData.user.id,
        p_challenge_id: challenge.id,
        p_passed: passed,
        p_total: total,
        p_chars: source.replace(/\r\n/g, '\n').length,
      });
      if (error) return response({ error: error.message }, 409);
      return response({
        ok: true,
        submission: (data as Record<string, unknown>)?.submission,
        publicTests: results.filter((result, index) => !challenge.tests[index]?.hidden),
        passed,
        total,
        done: passed === total,
      });
    }

    if (body.action === 'finish') {
      const force = body.force === true;
      const { data, error } = await userClient.rpc('finish_nerdlyy_classic_arena_round', {
        p_room_code: code,
        p_force: force,
      });
      if (error) return response({ error: error.message }, 409);
      return response(data ?? { ok: true, finished: false });
    }

    return response({ error: 'Unsupported Arena command.' }, 400);
  } catch (error) {
    console.error('arena-judge failed:', error);
    return response({ error: error instanceof Error ? error.message.slice(0, 300) : 'Arena judge failed.' }, 503);
  }
});
