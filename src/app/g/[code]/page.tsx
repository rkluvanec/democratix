'use client';

import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import { useAccount } from '@/client/account';
import { api, loadSession, saveSession, BOT_LEVEL_NAME, type BotLevel } from '@/client/api';
import { BotBadge, Chat } from '@/client/Chat';
import { Game } from '@/client/Game';
import { useGame } from '@/client/useGame';

export default function GamePage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = use(params);
  const code = raw.toUpperCase();
  const { session, setSession, view, error, setError, act, sendChat, backToLobby, clockOffset } = useGame(code);
  const [name, setName] = useState('');
  const [level, setLevel] = useState<BotLevel>('medium');
  const account = useAccount();
  const profile = account.me?.profile ?? null;
  const nickname = profile?.name ?? '';
  useEffect(() => setName((n) => n || nickname), [nickname]);
  const join = async (as: string) => {
    try {
      const s = await api.join(code, as);
      saveSession(s);
      setSession(s);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  // Running ranked game opened on a device without a seat: the account takes its own seat back.
  const lost = !!view?.ranked && !!view.game && view.me === null && view.game.phase !== 'ended' && !!profile;
  useEffect(() => {
    if (!lost || loadSession(code)) return;
    api.join(code, '').then(
      (s) => {
        saveSession(s);
        setSession(s);
      },
      () => {}, // not a player of this game: keep watching
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lost, code]);
  // The rating of the signed-in player changed.
  const booked = !!view?.ranked?.result;
  const { refresh: refreshAccount, signedIn } = account;
  useEffect(() => {
    if (booked && signedIn) void refreshAccount();
  }, [booked, signedIn, refreshAccount]);
  // Errors are shown as a toast; hide it after a while.
  useEffect(() => {
    if (!error || !view) return;
    const t = setTimeout(() => setError(null), 6000);
    return () => clearTimeout(t);
  }, [error, view, setError]);

  if (!view) {
    return (
      <main style={{ padding: 24 }}>
        {error ? (
          <div className="col" style={{ maxWidth: 420 }}>
            <div className="error">{error}</div>
            <Link href="/">Späť</Link>
          </div>
        ) : (
          'Načítavam…'
        )}
      </main>
    );
  }

  const inLobby = !view.game;
  const joined = view.me !== null;

  if (inLobby) {
    const isHost = view.me === view.lobby.host;
    const n = view.lobby.players.length;
    return (
      <main className="lobby col">
        <div className="lobby-top">
          <h1>
            <Link href="/" title="Na hlavnú stránku">
              DEMOCRATIX
            </Link>
          </h1>
          <Link className="button" href="/">
            Hlavná stránka
          </Link>
        </div>
        <div className="panel col lobby-code">
          <span className="row" style={{ justifyContent: 'space-between' }}>
            <span className="muted">Kód hry</span>
            {view.ranked && <span className="badge">HODNOTENÁ HRA</span>}
          </span>
          <span className="code">{view.code}</span>
          <span className="muted">Pošli kód alebo odkaz ostatným hráčom.</span>
        </div>
        {error && <div className="error">{error}</div>}
        <div className="panel col">
          <h3>Hráči ({n}/5)</h3>
          {view.lobby.players.map((p) => (
            <div key={p.id} className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
              <span className="row" style={{ gap: '0 6px', minWidth: 0, overflowWrap: 'anywhere' }}>
                {p.name}
                {p.bot && <BotBadge level={BOT_LEVEL_NAME[p.bot]} />}
                {p.id === view.lobby.host && <span className="muted">· zakladateľ</span>}
                {p.id === view.me && <span className="muted">· ty</span>}
              </span>
              <span className="row" style={{ flexWrap: 'nowrap', flex: '0 0 auto' }}>
                {view.ranked && <span className="muted nowrap">{view.ranked.ratings[p.id]} ELO</span>}
                {isHost && session && p.id !== view.lobby.host && (
                  <button
                    style={{ padding: '2px 10px', fontSize: 12 }}
                    onClick={() => api.removeBot(session, p.id).catch((e) => setError((e as Error).message))}
                  >
                    Odobrať
                  </button>
                )}
              </span>
            </div>
          ))}
          {isHost && session && !view.ranked && n < 5 && (
            <div className="row" style={{ marginTop: 6 }}>
              <select value={level} onChange={(e) => setLevel(e.target.value as BotLevel)}>
                {(Object.keys(BOT_LEVEL_NAME) as BotLevel[]).map((l) => (
                  <option key={l} value={l}>
                    {BOT_LEVEL_NAME[l]}
                  </option>
                ))}
              </select>
              <button onClick={() => api.addBot(session, level).catch((e) => setError((e as Error).message))}>Pridať bota</button>
            </div>
          )}
        </div>
        {!joined && view.ranked && (
          <button
            className="primary"
            disabled={!account.ready || n >= 5}
            onClick={() => (profile ? join('') : account.open('Toto je hodnotená hra. Pripojiť sa dá iba s účtom.'))}
          >
            {n >= 5 ? 'Hra je plná' : profile ? `Pripojiť sa ako ${profile.name}` : 'Prihlásiť sa a pripojiť'}
          </button>
        )}
        {!joined && !view.ranked && (
          <div className="row">
            <input placeholder="Tvoje meno" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} style={{ flex: 1 }} />
            <button className="primary" disabled={!name.trim()} onClick={() => join(name)}>
              Pripojiť sa
            </button>
          </div>
        )}
        {isHost && session && (
          <button
            className="primary"
            disabled={n < 3 || n > 5}
            onClick={async () => {
              try {
                await api.start(session);
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            {n < 3 ? `Čakáme na hráčov (min. 3)` : 'Spustiť hru'}
          </button>
        )}
        {joined && !isHost && <span className="muted">Čakáme, kým zakladateľ spustí hru…</span>}
        <Chat fill chat={view.chat} players={view.lobby.players} send={joined ? sendChat : null} />
      </main>
    );
  }

  return (
    <main>
      {error && (
        <div className="error toast" onClick={() => setError(null)}>
          {error}
        </div>
      )}
      <Game
        spectator={!joined}
        g={view.game!}
        act={act}
        clockOffset={clockOffset}
        chat={view.chat}
        ranked={view.ranked}
        bots={Object.fromEntries(view.lobby.players.filter((p) => p.bot).map((p) => [p.id, p.bot!]))}
        sendChat={joined ? sendChat : null}
        onLobby={joined ? backToLobby : null}
      />
    </main>
  );
}
