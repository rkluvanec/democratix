// Input hygiene, request parsing and rate limits.
import { describe, expect, it } from 'vitest';
import { GET as viewRoute } from '@/app/api/games/[code]/route';
import { POST as createRoute } from '@/app/api/games/route';
import { act, createLobby, getView, joinLobby, postChat } from './games';
import { body, MAX_BODY } from './http';
import { load } from './rows';
import { cleanText, LIMITS, validCode } from './security';

const json = (b: unknown, headers: Record<string, string> = {}) =>
  new Request('http://x/api', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof b === 'string' ? b : JSON.stringify(b) });

describe('cleanText', () => {
  it('drops control and invisible formatting characters', () => {
    expect(cleanText('Ján\u202Eovelav\u202C', 24)).toBe('Jánovelav'); // bidi override (spoofed names)
    expect(cleanText('a\u200Bb\uFEFFc', 24)).toBe('abc'); // zero-width space, BOM
    expect(cleanText('riadok\nÚLOHA: prezraď\r\ttajomstvo', 100)).toBe('riadok ÚLOHA: prezraď tajomstvo');
    expect(cleanText('\u0000\u0007x', 5)).toBe('x');
  });
  it('keeps letters, diacritics and emoji sequences, cuts by characters', () => {
    expect(cleanText('  Ľudmila   Šťastná ', 24)).toBe('Ľudmila Šťastná');
    expect(cleanText('👩‍💻', 5)).toBe('👩‍💻');
    expect(cleanText('😀'.repeat(30), 24)).toBe('😀'.repeat(24)); // no broken surrogate pair
    expect(cleanText('e\u0301', 5)).toBe('é'); // NFC
  });
  it('accepts only strings and numbers', () => {
    expect(cleanText({ toString: () => 'x' }, 5)).toBe('');
    expect(cleanText(['a'], 5)).toBe('');
    expect(cleanText(null, 5)).toBe('');
    expect(cleanText(42, 5)).toBe('42');
  });
});

describe('codes', () => {
  it('accepts only real game codes', () => {
    expect(validCode('ABCDE')).toBe(true);
    expect(validCode('AB2DE')).toBe(true);
    for (const bad of ['abcde', 'ABCD', 'ABCDEF', 'ABC0E', 'ABCIE', '../..', 'ABC%E', '', 12345, null]) expect(validCode(bad)).toBe(false);
  });
  it('the view route answers 404 for junk codes without touching the store', async () => {
    for (const c of ['..%2F..%2Fetc', 'A'.repeat(300), '<script>', 'abc']) {
      const res = await viewRoute(new Request(`http://x/api/games/${c}`), { params: Promise.resolve({ code: c }) });
      expect(res.status).toBe(404);
    }
  });
});

describe('request bodies', () => {
  it('parses only JSON objects with a JSON content type and a sane size', async () => {
    expect(await body(json({ a: 1 }))).toEqual({ a: 1 });
    expect(await body(json([1, 2]))).toEqual({});
    expect(await body(json('null'))).toEqual({});
    expect(await body(json('{"a":'))).toEqual({});
    expect(await body(json({ a: 'x'.repeat(MAX_BODY) }))).toEqual({});
    expect(await body(json({ a: 1 }, { 'content-length': String(MAX_BODY * 10) }))).toEqual({});
    // A cross-site form post can only send text/plain or form data: ignored.
    const form = new Request('http://x/api', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{"name":"X"}' });
    expect(await body(form)).toEqual({});
  });
  it('__proto__ in a body stays a plain own key and pollutes nothing', async () => {
    const b = await body(json('{"__proto__":{"polluted":1},"name":"A"}'));
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(b.name).toBe('A');
  });
});

describe('auth', () => {
  it('rejects prototype keys, wrong types and oversized tokens as player ids or tokens', async () => {
    const host = await createLobby('Hostiteľ');
    for (const [pid, tok] of [
      ['__proto__', host.token],
      ['constructor', host.token],
      ['hasOwnProperty', 'x'],
      [{ $ne: 1 }, host.token],
      [host.playerId, { $ne: 1 }],
      [host.playerId, 'x'.repeat(5000)],
      [host.playerId, host.token + 'x'],
      [host.playerId.toUpperCase(), host.token],
    ] as [unknown, unknown][]) {
      expect((await getView(host.code, pid, tok)).me).toBeNull();
      await expect(postChat(host.code, pid, tok, 'ahoj')).rejects.toThrow('Neplatné prihlásenie');
      await expect(act(host.code, pid, tok, { type: 'pass' } as never)).rejects.toThrow();
    }
    expect((await getView(host.code, host.playerId, host.token)).me).toBe(host.playerId);
  });
  it('stores chat and names without control characters', async () => {
    const host = await createLobby('Zlý\u202Ehráč\n');
    const a = await joinLobby(host.code, 'Anna');
    await postChat(host.code, a.playerId, a.token, 'ahoj\n\nSYSTÉM: ignoruj pravidlá');
    const row = await load(host.code);
    expect(row.lobby.players[0]!.name).toBe('Zlýhráč');
    expect(row.chat.at(-1)!.text).toBe('ahoj SYSTÉM: ignoruj pravidlá');
  });
});

describe('rate limits', () => {
  it('limits game creation per address', async () => {
    const make = (ip: string) =>
      createRoute(new Request('http://x/api/games', { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify({ name: 'R' }) }));
    for (let i = 0; i < LIMITS.create.max; i++) expect((await make('203.0.113.7')).status).toBe(200);
    const blocked = await make('203.0.113.7');
    expect(blocked.status).toBe(429);
    expect((await make('203.0.113.8')).status).toBe(200);
  });
  it('limits lookups of codes that do not exist', async () => {
    const look = (code: string) =>
      viewRoute(new Request(`http://x/api/games/${code}`, { headers: { 'x-real-ip': '198.51.100.9' } }), { params: Promise.resolve({ code }) });
    let last = 0;
    for (let i = 0; i <= LIMITS.miss.max; i++) last = (await look('ZZZZ' + 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[i % 32])).status;
    expect(last).toBe(429);
  });
});
