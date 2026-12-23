import 'server-only';
import { NextResponse } from 'next/server';
import { ApiError } from './rows';
import { validCode } from './security';

const NO_STORE = { 'cache-control': 'no-store' };

export async function handle<T>(fn: () => Promise<T>) {
  try {
    return NextResponse.json(await fn(), { headers: NO_STORE });
  } catch (e) {
    if (e instanceof ApiError) return NextResponse.json({ error: e.message, text: e.text }, { status: e.status, headers: NO_STORE });
    console.error(e);
    return NextResponse.json({ error: 'Chyba servera' }, { status: 500, headers: NO_STORE });
  }
}

/** Largest JSON body any endpoint accepts (an action or a chat line is well under 2 KB). */
export const MAX_BODY = 16 * 1024;

/**
 * The request's JSON object, or {} for anything else: a wrong content type (which also stops
 * cross-site form posts), a body over MAX_BODY, broken JSON, or JSON that is not an object.
 */
export async function body(req: Request): Promise<Record<string, unknown>> {
  if (!(req.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) return {};
  const declared = Number(req.headers.get('content-length') ?? 0);
  if (declared > MAX_BODY) return {};
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) return {};
    const b: unknown = JSON.parse(text);
    return b && typeof b === 'object' && !Array.isArray(b) ? (b as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Upper-cased game code from the URL, or null when it cannot be a game code. */
export async function codeParam(ctx: { params: Promise<{ code: string }> }): Promise<string | null> {
  const { code } = await ctx.params;
  const c = String(code ?? '').toUpperCase();
  return validCode(c) ? c : null;
}

export const notFound = () =>
  NextResponse.json({ error: 'Hra s týmto kódom neexistuje' }, { status: 404, headers: NO_STORE });
