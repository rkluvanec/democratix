// Who is signed in: the browser sends its Supabase access token with each request that needs an account.
import 'server-only';
import { createClient, isAuthRetryableFetchError, type SupabaseClient } from '@supabase/supabase-js';
import { accounts, type Profile } from './accounts';
import { ApiError } from './rows';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const g = globalThis as unknown as { __dxAuth?: SupabaseClient | null };
function verifier(): SupabaseClient | null {
  if (g.__dxAuth === undefined) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    g.__dxAuth = url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  }
  return g.__dxAuth;
}

/** Account id of the caller, or null when nobody is signed in or the token is not valid. */
export async function userId(req: Request): Promise<string | null> {
  const token = /^Bearer ([\w.:-]{1,4096})$/.exec(req.headers.get('authorization') ?? '')?.[1];
  if (!token) return null;
  const supa = verifier();
  if (!supa) {
    // Local development without Supabase: "dev:<uuid>" stands for a signed-in account.
    const id = token.startsWith('dev:') ? token.slice(4) : '';
    return process.env.NODE_ENV !== 'production' && UUID.test(id) ? id : null;
  }
  // Checks the signature and the expiry of the token.
  const { data, error } = await supa.auth.getClaims(token).catch((e: unknown) => ({ data: null, error: e }));
  // Supabase did not answer: that says nothing about the token, so the player must not be signed out.
  if (isAuthRetryableFetchError(error)) throw new ApiError('Prihlásenie sa teraz nedá overiť, skús to o chvíľu', 503);
  const c = data?.claims;
  if (error || !c || c.role !== 'authenticated' || c.is_anonymous || typeof c.sub !== 'string' || !UUID.test(c.sub)) return null;
  return c.sub;
}

export async function requireUser(req: Request): Promise<string> {
  const id = await userId(req);
  if (!id) throw new ApiError('Najprv sa prihlás', 401);
  return id;
}

/** Profile of the caller if they are signed in and have chosen a nickname. */
export async function callerProfile(req: Request): Promise<Profile | null> {
  const id = await userId(req);
  return id ? accounts().get(id) : null;
}
