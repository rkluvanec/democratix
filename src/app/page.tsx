'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AccountButton, useAccount } from '@/client/account';
import { api, ApiFail, loadSession, saveSession } from '@/client/api';

const NEEDS_ACCOUNT = 'Na hodnotenú hru treba účet, aby sa ti dalo počítať ELO.';
const MODE_KEY = 'dx:ranked';

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ranked, setRanked] = useState(false);
  const account = useAccount();
  const profile = account.me?.profile ?? null;

  // The choice survives signing in through another site.
  useEffect(() => setRanked(sessionStorage.getItem(MODE_KEY) === '1'), []);
  const choose = (r: boolean) => {
    sessionStorage.setItem(MODE_KEY, r ? '1' : '0');
    setRanked(r);
  };
  // Friendly games: the nickname is only a suggestion.
  const nickname = profile?.name ?? '';
  useEffect(() => setName((n) => n || nickname), [nickname]);

  async function run(fn: () => Promise<{ code: string; playerId: string; token: string }>) {
    setBusy(true);
    setError(null);
    try {
      const s = await fn();
      saveSession(s);
      router.push(`/g/${s.code}`);
    } catch (e) {
      if (e instanceof ApiFail && e.status === 401) account.open(NEEDS_ACCOUNT);
      else setError((e as Error).message);
      setBusy(false);
    }
  }

  const create = () => {
    if (!ranked) return void run(() => api.create(name));
    if (!profile) return account.open(NEEDS_ACCOUNT);
    void run(api.createRanked);
  };

  // Whoever left the room for the home page still has a place in it: joining again would add them twice.
  const join = () => (loadSession(code) ? router.push(`/g/${code}`) : void run(() => api.join(code, name || nickname)));

  return (
    <main className="home">
      <div className="home-cover">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/ui/obal-1400.webp"
          srcSet="/ui/obal-720.webp 720w, /ui/obal-1400.webp 1400w"
          sizes="(max-aspect-ratio: 5/4) 100vw, 100dvh"
          alt="Democratix"
        />
      </div>
      <div className="home-form col">
        <h1 className="sr-only">Democratix</h1>
        <div className="home-account">
          <Link className="button small" href="/rebricek">
            Rebríček
          </Link>
          <AccountButton />
        </div>
        <p className="muted home-intro">
          Vyskúšaj viesť kampaň, vyhrať voľby, zostaviť koalíciu a 4 roky vládnuť. 3 až 5 hráčov.
        </p>
        {error && (
          <div className="error" onClick={() => setError(null)}>
            {error}
          </div>
        )}
        <div className="seg" role="radiogroup" aria-label="Typ hry">
          <button role="radio" aria-checked={!ranked} onClick={() => choose(false)}>
            Priateľská hra
          </button>
          <button role="radio" aria-checked={ranked} onClick={() => choose(true)}>
            Hodnotená hra
          </button>
        </div>
        {ranked ? (
          <div className="home-who">
            {profile ? (
              <span>
                Hráš ako <strong>{profile.name}</strong>
              </span>
            ) : (
              <span>Iba pre prihlásených hráčov</span>
            )}
            <span className="muted">Bez botov. Výsledok zmení tvoje ELO.</span>
          </div>
        ) : (
          <label className="home-who">
            <span>Tvoje meno</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} />
          </label>
        )}
        <button className="primary" disabled={busy || (ranked ? !account.ready : !name.trim())} onClick={create}>
          {!ranked ? 'Založiť novú hru' : profile || !account.ready ? 'Založiť hodnotenú hru' : 'Prihlásiť sa a hrať'}
        </button>
        <div className="home-or muted">alebo sa pripoj k hre</div>
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          <input
            placeholder="Kód hry"
            aria-label="Kód hry"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={5}
            style={{ flex: 1, minWidth: 0, textTransform: 'uppercase', letterSpacing: 3 }}
          />
          <button disabled={busy || code.length !== 5 || !(ranked || name.trim())} onClick={join}>
            Pripojiť sa
          </button>
        </div>
        <div className="home-or muted">hráš prvýkrát?</div>
        <Link className="button" href="/tutorial" style={{ textAlign: 'center' }}>
          Spustiť tutoriál
        </Link>
      </div>
    </main>
  );
}
