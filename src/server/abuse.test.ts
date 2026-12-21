// Server-side abuse: forged tokens, junk payloads, griefing in the lobby, races.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, addBot, backToLobby, createLobby, getView, joinLobby, postChat, removePlayer, startGame } from './games';
import { load } from './rows';

describe('abuse', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(1_900_000_000_000);
  });

  async function table() {
    const host = await createLobby('Hostiteľ');
    const a = await joinLobby(host.code, 'Anna');
    const b = await joinLobby(host.code, 'Boris');
    return { host, a, b };
  }

  it('validates names', async () => {
    await expect(createLobby('   ')).rejects.toThrow('Zadaj meno');
    await expect(createLobby({ toString: 1 })).rejects.toThrow();
    const long = await createLobby('x'.repeat(500));
    expect((await load(long.code)).lobby.players[0]!.name).toHaveLength(24);
    await expect(joinLobby(long.code, 'X'.repeat(24))).rejects.toThrow('meno');
  });

  it('caps the lobby and refuses joining a running game', async () => {
    const { host } = await table();
    await joinLobby(host.code, 'Cyril');
    await joinLobby(host.code, 'Dana');
    await expect(joinLobby(host.code, 'Eva')).rejects.toThrow('plná');
    await startGame(host.code, host.playerId, host.token);
    await expect(joinLobby(host.code, 'Fero')).rejects.toThrow('začala');
  });

  it('host can remove a stranger from the lobby; the removed token stops working', async () => {
    const { host, a } = await table();
    await expect(removePlayer(host.code, a.playerId, a.token, host.playerId)).rejects.toThrow('zakladateľ');
    await expect(removePlayer(host.code, host.playerId, host.token, host.playerId)).rejects.toThrow('neexistuje');
    await removePlayer(host.code, host.playerId, host.token, a.playerId);
    const v = await getView(host.code, a.playerId, a.token);
    expect(v.me).toBeNull();
    await expect(postChat(host.code, a.playerId, a.token, 'ahoj')).rejects.toThrow('prihlásenie');
  });

  it('refuses forged tokens and other players ids', async () => {
    const { host, a, b } = await table();
    await startGame(host.code, host.playerId, host.token);
    const junk = { type: 'ready', ready: true } as const;
    await expect(act(host.code, a.playerId, b.token, junk)).rejects.toThrow('prihlásenie');
    await expect(act(host.code, a.playerId, undefined, junk)).rejects.toThrow('prihlásenie');
    await expect(act(host.code, { id: a.playerId }, a.token, junk)).rejects.toThrow('prihlásenie');
    await expect(startGame(host.code, a.playerId, a.token)).rejects.toThrow();
    await expect(addBot(host.code, a.playerId, a.token, 'hard')).rejects.toThrow('zakladateľ');
  });

  it('answers junk actions with a clean 400 and leaves the game untouched', async () => {
    const { host, a } = await table();
    await startGame(host.code, host.playerId, host.token);
    const before = JSON.stringify((await load(host.code)).state);
    for (const bad of [undefined, null, 42, 'play', [], {}, { type: 'play' }, { type: 'play', cardId: '__proto__' },
      { type: 'place', cardId: 'constructor' }, { type: 'play', cardId: 'x', cells: [1, 1] }, { type: 'vote', yes: 'yes' }]) {
      const err = await act(host.code, a.playerId, a.token, bad as never).then(() => null, (e) => e);
      expect(err).toBeTruthy();
      expect(err.status).toBe(400);
    }
    expect(JSON.stringify((await load(host.code)).state)).toBe(before);
  });

  it('limits chat flooding and message length', async () => {
    const { host } = await table();
    await postChat(host.code, host.playerId, host.token, 'y'.repeat(5000));
    expect((await load(host.code)).chat[0]!.text).toHaveLength(300);
    for (let i = 0; i < 4; i++) await postChat(host.code, host.playerId, host.token, `správa ${i}`);
    await expect(postChat(host.code, host.playerId, host.token, 'ešte')).rejects.toThrow('rýchlo');
  });

  it('cannot reset a running game to the lobby', async () => {
    const { host, a } = await table();
    await startGame(host.code, host.playerId, host.token);
    await expect(backToLobby(host.code, a.playerId, a.token)).rejects.toThrow('neskončila');
    await expect(backToLobby(host.code, 'nobody', 'x')).rejects.toThrow('prihlásenie');
  });

  it('parallel requests do not lose updates', async () => {
    const { host, a, b } = await table();
    await Promise.all([
      postChat(host.code, host.playerId, host.token, 'h'),
      postChat(host.code, a.playerId, a.token, 'a'),
      postChat(host.code, b.playerId, b.token, 'b'),
    ]);
    expect((await load(host.code)).chat.map((m) => m.text).sort()).toEqual(['a', 'b', 'h']);
  });

  it('spectators without a token see no hand, deck or hidden cards', async () => {
    const { host } = await table();
    await startGame(host.code, host.playerId, host.token);
    const v = await getView(host.code, null, null);
    expect(v.me).toBeNull();
    for (const p of v.game!.players) {
      expect(p.hand).toBeUndefined();
      expect(p.deck).toBeUndefined();
    }
    expect(JSON.stringify(v)).not.toContain('token');
    // The public Realtime key does not reveal the game code.
    expect(v.ping).toMatch(/^[0-9a-f]{32}$/);
    expect(v.ping).not.toContain(host.code);
  });
});
