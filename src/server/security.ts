// Input hygiene and abuse limits shared by the API routes.
import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { ApiError } from './rows';
import { store } from './store';

/** Game codes: 5 characters from the alphabet used by newCode (no 0/O, 1/I). */
export const CODE_RE = /^[A-HJ-NP-Z2-9]{5}$/;
export const validCode = (code: unknown): code is string => typeof code === 'string' && CODE_RE.test(code);

/** Player ids are 16 hex characters (randomBytes(8)). */
export const validPlayerId = (id: unknown): id is string => typeof id === 'string' && /^[0-9a-f]{16}$/.test(id);

/**
 * Text typed by a person (names, chat): NFC, no control or invisible formatting characters
 * (bidi overrides, zero-width spaces), single spaces, at most `max` characters.
 * The zero-width joiner stays so that emoji sequences keep working.
 */
export function cleanText(value: unknown, max: number): string {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  const s = String(value)
    .normalize('NFC')
    .replace(/\p{Cc}/gu, ' ')
    .replace(/(?!\u200d)\p{Cf}/gu, '')
    .replace(/[\p{Zl}\p{Zp}]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
  return Array.from(s).slice(0, max).join('').trim();
}

/** Constant-time comparison of two hex digests. */
export function sameDigest(a: string | undefined, b: string): boolean {
  if (typeof a !== 'string' || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

const secret = () => process.env.DX_PING_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? 'local-dev';

/** The caller's address as Vercel reports it, keyed so that no raw IP address is stored. */
export function clientKey(req: Request): string {
  // Vercel sets these from the connection and overwrites what the client sends.
  const ip =
    req.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() ??
    req.headers.get('x-real-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown';
  return createHmac('sha256', secret()).update(`ip:${ip}`).digest('hex').slice(0, 24);
}

export interface Limit {
  /** Requests allowed per window. */
  max: number;
  /** Window length in seconds. */
  window: number;
}

/** Per-address limits (generous for players, tight for scripts). */
export const LIMITS = {
  create: { max: 20, window: 3600 },
  join: { max: 30, window: 600 },
  /** Lookups of codes that do not exist (guessing codes). */
  miss: { max: 60, window: 600 },
  lobby: { max: 120, window: 600 },
  /** Own profile: reading it. */
  me: { max: 240, window: 600 },
  /** Own profile: nickname changes and deletion. */
  account: { max: 20, window: 3600 },
  board: { max: 120, window: 600 },
} satisfies Record<string, Limit>;

/** Throws 429 when the caller used up `name`'s limit. Fails open if the limit store is unavailable. */
export async function rateLimit(req: Request, name: keyof typeof LIMITS) {
  const { max, window } = LIMITS[name];
  const ok = await store().hit(`${name}:${clientKey(req)}`, max, window);
  if (!ok) throw new ApiError('Príliš veľa pokusov. Skús to znova o chvíľu.', 429);
}
