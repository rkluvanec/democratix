'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, errorText, loadSession, saveSession } from '@/client/api';
import { LangSwitch, useLang, useT } from '@/client/lang';
import { tie } from '@/client/shared';
import type { Text } from '@/i18n/text';

export default function Home() {
  const router = useRouter();
  const t = useT();
  const { lang } = useLang();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<Text | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<{ code: string; playerId: string; token: string }>) {
    setBusy(true);
    setError(null);
    try {
      const s = await fn();
      saveSession(s);
      router.push(`/g/${s.code}`);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  // Whoever left the room for the home page still has a place in it: joining again would add them twice.
  const join = () => (loadSession(code) ? router.push(`/g/${code}`) : void run(() => api.join(code, name, lang)));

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
        <LangSwitch />
        <p className="muted" style={{ margin: 0 }}>
          {tie(t('Vyskúšaj viesť kampaň, vyhrať voľby, zostaviť koalíciu a 4 roky vládnuť. 3 až 5 hráčov.'))}
        </p>
        {error && (
          <div className="error" onClick={() => setError(null)}>
            {t(error)}
          </div>
        )}
        <label className="col" style={{ gap: 4 }}>
          <span>{t('Tvoje meno')}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} />
        </label>
        <button className="primary" disabled={busy || !name.trim()} onClick={() => run(() => api.create(name, lang))}>
          {t('Založiť novú hru')}
        </button>
        <div className="home-or muted">{t('alebo sa pripoj k hre')}</div>
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          <input
            placeholder={t('Kód hry')}
            aria-label={t('Kód hry')}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={5}
            style={{ flex: 1, minWidth: 0, textTransform: 'uppercase', letterSpacing: 3 }}
          />
          <button disabled={busy || !name.trim() || code.length !== 5} onClick={join}>
            {t('Pripojiť sa')}
          </button>
        </div>
        <div className="home-or muted">{t('hráš prvýkrát?')}</div>
        <Link className="button" href="/tutorial" style={{ textAlign: 'center' }}>
          {t('Spustiť tutoriál')}
        </Link>
      </div>
    </main>
  );
}
