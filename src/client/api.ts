import type { Action } from '@/engine/engine';
import type { PlayerView } from '@/engine/view';

export interface Session {
  code: string;
  playerId: string;
  token: string;
}

export type BotLevel = 'easy' | 'medium' | 'hard';
export const BOT_LEVEL_NAME: Record<BotLevel, string> = { easy: 'Ľahký', medium: 'Stredný', hard: 'Ťažký' };

export interface ChatMessage {
  id: number;
  at: number;
  from: string | null;
  name: string;
  bot: boolean;
  text: string;
}

export interface ClientView {
  code: string;
  version: number;
  lobby: { host: string; players: { id: string; name: string; bot?: BotLevel }[] };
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
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Chyba ${res.status}`);
  return data as T;
}

export const api = {
  create: (name: string) => call<Session>('/api/games', { method: 'POST', body: JSON.stringify({ name }) }),
  join: (code: string, name: string) =>
    call<Session>(`/api/games/${code}/join`, { method: 'POST', body: JSON.stringify({ name }) }),
  view: (code: string, s: Session | null) =>
    call<ClientView>(`/api/games/${code}?p=${encodeURIComponent(s?.playerId ?? '')}`, { token: s?.token }),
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
  act: (s: Session, action: Action) =>
    call(`/api/games/${s.code}/action`, {
      method: 'POST',
      token: s.token,
      body: JSON.stringify({ playerId: s.playerId, action }),
    }),
};
