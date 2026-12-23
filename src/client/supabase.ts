'use client';

import { createClient } from '@supabase/supabase-js';

export const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const SUPA_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const browser = typeof window !== 'undefined';

/** This page load is a return from Google, Facebook or Apple (read before the client clears the address). */
export const oauthReturn = browser && /[?&#](code|error)=/.test(location.search + location.hash);

/** One client for realtime pings and for signing in; null in local development without Supabase. */
export const supabase =
  SUPA_URL && SUPA_KEY
    ? createClient(SUPA_URL, SUPA_KEY, {
        auth: { flowType: 'pkce', persistSession: browser, autoRefreshToken: browser, detectSessionInUrl: browser },
      })
    : null;

/** Local development without Supabase: any e-mail signs in at once (the server refuses this in production). */
export const DEV_ACCOUNTS = !supabase && process.env.NODE_ENV === 'development';
const DEV_KEY = 'dx:dev-account';

export function devAccount(): string | null {
  return DEV_ACCOUNTS && browser ? localStorage.getItem(DEV_KEY) : null;
}
export async function devSignIn(email: string | null) {
  if (!email) return localStorage.removeItem(DEV_KEY);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(email.toLowerCase())));
  const hex = Array.from(digest.slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
  localStorage.setItem(DEV_KEY, hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5'));
}

/** Token that proves to our API who is signed in. */
export async function accessToken(): Promise<string | null> {
  if (!supabase) {
    const id = devAccount();
    return id && `dev:${id}`;
  }
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export type Provider = 'google' | 'facebook' | 'apple';
export const PROVIDERS: Provider[] = ['google', 'facebook', 'apple'];

let enabled: Promise<Provider[]> | null = null;
/** Providers switched on in Supabase; a button is shown only for these. */
export function enabledProviders(): Promise<Provider[]> {
  if (!SUPA_URL || !SUPA_KEY) return Promise.resolve([]);
  enabled ??= fetch(`${SUPA_URL}/auth/v1/settings`, { headers: { apikey: SUPA_KEY } })
    .then((r) => r.json())
    .then((s: { external?: Record<string, boolean> }) => PROVIDERS.filter((p) => s.external?.[p]))
    .catch(() => {
      enabled = null;
      return [];
    });
  return enabled;
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'Nesprávny e-mail alebo heslo.',
  weak_password: 'Heslo je príliš slabé. Skús dlhšie.',
  same_password: 'Nové heslo musí byť iné ako doterajšie.',
  otp_expired: 'Kód nesedí alebo už neplatí.',
  over_email_send_rate_limit: 'E-mail už odišiel. Ďalší sa dá poslať o chvíľu.',
  over_request_rate_limit: 'Príliš veľa pokusov. Skús to o chvíľu.',
  email_address_invalid: 'Skontroluj e-mailovú adresu.',
  validation_failed: 'Skontroluj e-mailovú adresu.',
  email_address_not_authorized: 'Na túto adresu sa zatiaľ nedá poslať e-mail.',
  signup_disabled: 'Nové účty sa teraz nedajú zakladať.',
  user_banned: 'Tento účet je zablokovaný.',
};
/** Slovak text for an error from Supabase Auth. */
export const authMessage = (e: { code?: string } | null | undefined) =>
  MESSAGES[e?.code ?? ''] ?? 'Nepodarilo sa to. Skús to znova.';
