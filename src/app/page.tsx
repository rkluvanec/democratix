'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, saveSession } from '@/client/api';

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<{ code: string; playerId: string; token: string }>) {
    setBusy(true);
    setError(null);
    try {
      const s = await fn();
      saveSession(s);
      router.push(`/g/${s.code}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <main style={{ maxWidth: 420, margin: '10vh auto', padding: 16 }} className="col">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/ui/back-wide.webp" alt="Democratix" style={{ width: '100%', borderRadius: 14 }} />
      <h1 style={{ fontSize: 44, letterSpacing: 2, textAlign: 'center' }}>DEMOCRATIX</h1>
      <p className="muted">Vyskúšaj viesť kampaň, vyhrať voľby, zostaviť koalíciu a 4 roky vládnuť. 3 až 5 hráčov.</p>
      {error && <div className="error">{error}</div>}
      <label className="col">
        <span>Tvoje meno</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} />
      </label>
      <button className="primary" disabled={busy || !name.trim()} onClick={() => run(() => api.create(name))}>
        Založiť novú hru
      </button>
      <div className="row" style={{ marginTop: 16 }}>
        <input
          placeholder="Kód hry"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          maxLength={5}
          style={{ flex: 1, textTransform: 'uppercase', letterSpacing: 3 }}
        />
        <button disabled={busy || !name.trim() || code.length !== 5} onClick={() => run(() => api.join(code, name))}>
          Pripojiť sa
        </button>
      </div>
    </main>
  );
}
