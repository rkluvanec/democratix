'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AccountButton, useAccount } from './account';
import { api, type Board, type BoardRow } from './api';

export function Leaderboard() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { ready, me } = useAccount();
  // Loaded again after signing in or changing the nickname, so that the own row is marked.
  const name = me?.profile?.name;
  useEffect(() => {
    if (!ready) return;
    let on = true;
    api.leaderboard().then(
      (b) => on && setBoard(b),
      (e: Error) => on && setError(e.message),
    );
    return () => {
      on = false;
    };
  }, [ready, name]);

  return (
    <main className="lobby col ranking">
      <div className="lobby-top">
        <h1>Rebríček</h1>
        <div className="row" style={{ flexWrap: 'nowrap', minWidth: 0 }}>
          <AccountButton />
          <Link className="button" href="/">
            Hlavná stránka
          </Link>
        </div>
      </div>
      <p className="muted" style={{ margin: 0 }}>
        Poradie podľa ELO z hodnotených hier. Každý začína na 1000.
      </p>
      {error && <div className="error">{error}</div>}
      <div className="panel fill-panel rank-panel">
        {board?.rows.length === 0 ? (
          <div className="rank-empty muted">Zatiaľ nikto nedohral hodnotenú hru. Prvé miesto je voľné.</div>
        ) : (
          <div className="scroll">
            <table className="rank">
              <thead>
                <tr>
                  <th aria-label="Miesto">#</th>
                  <th>Hráč</th>
                  <th>ELO</th>
                  <th>Hry</th>
                  <th>Výhry</th>
                </tr>
              </thead>
              <tbody>
                {board?.rows.map((r) => <Row key={r.name} r={r} />)}
                {board?.mine && (
                  <>
                    <tr className="rank-gap" aria-hidden>
                      <td colSpan={5}>⋯</td>
                    </tr>
                    <Row r={board.mine} />
                  </>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}

function Row({ r }: { r: BoardRow }) {
  return (
    <tr className={r.me ? 'me' : undefined} aria-current={r.me || undefined}>
      <td>{r.place}.</td>
      <td>{r.name}</td>
      <td>
        <strong>{r.rating}</strong>
      </td>
      <td>{r.games}</td>
      <td>{r.wins}</td>
    </tr>
  );
}
