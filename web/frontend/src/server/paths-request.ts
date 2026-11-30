import 'server-only';

export async function readPathsJson(request: Request, maxBytes: number): Promise<
  | { ok: true; value: unknown }
  | { ok: false; status: 400 | 413; error: string }
> {
  const declared = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(declared) && declared > maxBytes) return { ok: false, status: 413, error: 'The request is too large.' };
  const raw = await request.text();
  if (Buffer.byteLength(raw, 'utf8') > maxBytes) return { ok: false, status: 413, error: 'The request is too large.' };
  try {
    return { ok: true, value: JSON.parse(raw) as unknown };
  } catch {
    return { ok: false, status: 400, error: 'Send valid JSON.' };
  }
}
