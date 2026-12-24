import type { Action } from '@/engine/engine';
import type { PlayerView } from '@/engine/view';
import { msg, sk, type Lang, type Text } from '@/i18n/text';

export interface Session {
  code: string;
  playerId: string;
  token: string;
}

export type BotLevel = 'easy' | 'medium' | 'hard';
/** Refused by the server; `text` is the reason, translated where it is shown. */
export class CallError extends Error {
  constructor(public text: Text) {
    super(sk(text));
  }
}
/** What to show for anything thrown by a call. */
export const errorText = (e: unknown): Text => (e instanceof CallError ? e.text : (e as Error).message);

export const BOT_LEVEL_NAME: Record<BotLevel, string> = { easy: 'Ľahký', medium: 'Stredný', hard: 'Ťažký' };

export interface ChatMessage {
  id: number;
  at: number;
  from: string | null;
  name: string;
  bot: boolean;
  text: string;
  /** The text in the reader's language, when it was written in another one. */
  tr?: string;
}

export interface ClientView {
  code: string;
  version: number;
  lobby: { host: string; players: { id: string; name: string; bot?: BotLevel; lang?: Lang; original?: boolean }[] };
  me: string | null;
  game: PlayerView | null;
  chat: ChatMessage[];
  serverTime: number;
  ping: string;
}

const key = (code: string) => `dx:${code.toUpperCase()}`;

export function saveSession(s: Session) {
  localStorage.setItem(key(s.code), JSON.stringify(s));
}
export function loadSession(code: string): Session | null {
  try {
    const raw = localStorage.getItem(key(code));
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

async function call<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(init.token ? { 'x-dx-token': init.token } : {}),
    },
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const { error, text } = data as { error?: string; text?: Text };
    throw new CallError(text ?? error ?? msg('Chyba {status}', { status: res.status }));
  }
  return data as T;
}

export const api = {
  /** `lang`: the language of the room's bots. */
  create: (name: string, lang: Lang) => call<Session>('/api/games', { method: 'POST', body: JSON.stringify({ name, lang }) }),
  join: (code: string, name: string, lang: Lang) =>
    call<Session>(`/api/games/${code}/join`, { method: 'POST', body: JSON.stringify({ name, lang }) }),
  view: (code: string, s: Session | null, lang: Lang) =>
    call<ClientView>(`/api/games/${code}?p=${encodeURIComponent(s?.playerId ?? '')}&l=${lang}`, { token: s?.token }),
  start: (s: Session) =>
    call(`/api/games/${s.code}/start`, { method: 'POST', token: s.token, body: JSON.stringify({ playerId: s.playerId }) }),
  backToLobby: (s: Session) =>
    call(`/api/games/${s.code}/lobby`, { method: 'POST', token: s.token, body: JSON.stringify({ playerId: s.playerId }) }),
  addBot: (s: Session, level: BotLevel) =>
    call(`/api/games/${s.code}/bots`, { method: 'POST', token: s.token, body: JSON.stringify({ playerId: s.playerId, level }) }),
  removeBot: (s: Session, botId: string) =>
    call(`/api/games/${s.code}/bots`, { method: 'POST', token: s.token, body: JSON.stringify({ playerId: s.playerId, remove: botId }) }),
  chat: (s: Session, text: string) =>
    call(`/api/games/${s.code}/chat`, { method: 'POST', token: s.token, body: JSON.stringify({ playerId: s.playerId, text }) }),
  /** `original`: other people's messages stay as they were written. */
  reader: (s: Session, lang: Lang, original: boolean) =>
    call(`/api/games/${s.code}/reader`, { method: 'POST', token: s.token, body: JSON.stringify({ playerId: s.playerId, lang, original }) }),
  act: (s: Session, action: Action) =>
    call(`/api/games/${s.code}/action`, {
      method: 'POST',
      token: s.token,
      body: JSON.stringify({ playerId: s.playerId, action }),
    }),
};
