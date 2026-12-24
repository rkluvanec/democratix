'use client';

import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import { api, errorText, saveSession, BOT_LEVEL_NAME, type BotLevel } from '@/client/api';
import { BotBadge, Chat } from '@/client/Chat';
import { Game } from '@/client/Game';
import { LangSwitch, useLang, useT } from '@/client/lang';
import { useGame } from '@/client/useGame';

export default function GamePage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = use(params);
  const t = useT();
  const { lang } = useLang();
  const code = raw.toUpperCase();
  const { session, setSession, view, error, setError, act, sendChat, translate, setTranslate, backToLobby, clockOffset } = useGame(code);
  const [name, setName] = useState('');
  const [level, setLevel] = useState<BotLevel>('medium');
  // Errors are shown as a toast; hide it after a while.
  useEffect(() => {
    if (!error || !view) return;
    const id = setTimeout(() => setError(null), 6000);
    return () => clearTimeout(id);
  }, [error, view, setError]);

  if (!view) {
    return (
      <main style={{ padding: 24 }}>
        {error ? (
          <div className="col" style={{ maxWidth: 420 }}>
            <div className="error">{t(error)}</div>
            <Link href="/">{t('Späť')}</Link>
          </div>
        ) : (
          t('Načítavam…')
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
            <Link href="/" title={t('Na hlavnú stránku')}>
              DEMOCRATIX
            </Link>
          </h1>
          <Link className="button" href="/">
            {t('Hlavná stránka')}
          </Link>
        </div>
        <div className="panel col lobby-code">
          <span className="row" style={{ justifyContent: 'space-between' }}>
            <span className="muted">{t('Kód hry')}</span>
            <LangSwitch />
          </span>
          <span className="code">{view.code}</span>
          <span className="muted">{t('Pošli kód alebo odkaz ostatným hráčom.')}</span>
        </div>
        {error && <div className="error">{t(error)}</div>}
        <div className="panel col">
          <h3>{t('Hráči ({n}/5)', { n })}</h3>
          {view.lobby.players.map((p) => (
            <div key={p.id} className="row" style={{ justifyContent: 'space-between' }}>
              <span className="row" style={{ gap: 6 }}>
                {p.name}
                {p.bot && <BotBadge level={BOT_LEVEL_NAME[p.bot]} />}
                {p.id === view.lobby.host && <span className="muted">· {t('zakladateľ')}</span>}
                {p.id === view.me && <span className="muted">· {t('ty')}</span>}
              </span>
              {isHost && session && p.id !== view.lobby.host && (
                <button
                  style={{ padding: '2px 10px', fontSize: 12 }}
                  onClick={() => api.removeBot(session, p.id).catch((e) => setError(errorText(e)))}
                >
                  {t('Odobrať')}
                </button>
              )}
            </div>
          ))}
          {isHost && session && n < 5 && (
            <div className="row" style={{ marginTop: 6 }}>
              <select value={level} onChange={(e) => setLevel(e.target.value as BotLevel)}>
                {(Object.keys(BOT_LEVEL_NAME) as BotLevel[]).map((l) => (
                  <option key={l} value={l}>
                    {t(BOT_LEVEL_NAME[l])}
                  </option>
                ))}
              </select>
              <button onClick={() => api.addBot(session, level).catch((e) => setError(errorText(e)))}>{t('Pridať bota')}</button>
            </div>
          )}
        </div>
        {!joined && (
          <div className="row">
            <input placeholder={t('Tvoje meno')} value={name} onChange={(e) => setName(e.target.value)} maxLength={24} style={{ flex: 1 }} />
            <button
              className="primary"
              disabled={!name.trim()}
              onClick={async () => {
                try {
                  const s = await api.join(code, name, lang);
                  saveSession(s);
                  setSession(s);
                } catch (e) {
                  setError(errorText(e));
                }
              }}
            >
              {t('Pripojiť sa')}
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
                setError(errorText(e));
              }
            }}
          >
            {n < 3 ? t('Čakáme na hráčov (min. 3)') : t('Spustiť hru')}
          </button>
        )}
        {joined && !isHost && <span className="muted">{t('Čakáme, kým zakladateľ spustí hru…')}</span>}
        <Chat fill chat={view.chat} players={view.lobby.players} send={joined ? sendChat : null} translate={translate} setTranslate={setTranslate} />
      </main>
    );
  }

  return (
    <main>
      {error && (
        <div className="error toast" onClick={() => setError(null)}>
          {t(error)}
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
        translate={translate}
        setTranslate={setTranslate}
        onLobby={joined ? backToLobby : null}
      />
    </main>
  );
}
