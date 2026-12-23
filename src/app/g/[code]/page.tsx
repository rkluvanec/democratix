'use client';

import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import { api, saveSession, BOT_LEVEL_NAME, type BotLevel } from '@/client/api';
import { BotBadge, Chat } from '@/client/Chat';
import { Game } from '@/client/Game';
import { useGame } from '@/client/useGame';

export default function GamePage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = use(params);
  const code = raw.toUpperCase();
  const { session, setSession, view, error, setError, act, sendChat, backToLobby, clockOffset } = useGame(code);
  const [name, setName] = useState('');
  const [level, setLevel] = useState<BotLevel>('medium');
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
          <span className="muted">Kód hry</span>
          <span className="code">{view.code}</span>
          <span className="muted">Pošli kód alebo odkaz ostatným hráčom.</span>
        </div>
        {error && <div className="error">{error}</div>}
        <div className="panel col">
          <h3>Hráči ({n}/5)</h3>
          {view.lobby.players.map((p) => (
            <div key={p.id} className="row" style={{ justifyContent: 'space-between' }}>
              <span className="row" style={{ gap: 6 }}>
                {p.name}
                {p.bot && <BotBadge level={BOT_LEVEL_NAME[p.bot]} />}
                {p.id === view.lobby.host && <span className="muted">· zakladateľ</span>}
                {p.id === view.me && <span className="muted">· ty</span>}
              </span>
              {isHost && session && p.id !== view.lobby.host && (
                <button
                  style={{ padding: '2px 10px', fontSize: 12 }}
                  onClick={() => api.removeBot(session, p.id).catch((e) => setError((e as Error).message))}
                >
                  Odobrať
                </button>
              )}
            </div>
          ))}
          {isHost && session && n < 5 && (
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
        {!joined && (
          <div className="row">
            <input placeholder="Tvoje meno" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} style={{ flex: 1 }} />
            <button
              className="primary"
              disabled={!name.trim()}
              onClick={async () => {
                try {
                  const s = await api.join(code, name);
                  saveSession(s);
                  setSession(s);
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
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
        bots={Object.fromEntries(view.lobby.players.filter((p) => p.bot).map((p) => [p.id, p.bot!]))}
        sendChat={joined ? sendChat : null}
        onLobby={joined ? backToLobby : null}
      />
    </main>
  );
}
