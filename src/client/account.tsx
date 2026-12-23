'use client';

import Link from 'next/link';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiFail, type Me } from './api';
import {
  authMessage,
  DEV_ACCOUNTS,
  devAccount,
  devSignIn,
  enabledProviders,
  oauthReturn,
  supabase,
  type Provider,
} from './supabase';
import { tie } from './shared';
import { Modal } from './ui';

type View = 'signin' | 'signup' | 'code' | 'forgot' | 'reset' | 'account';

interface Account {
  /** False until it is known whether somebody is signed in. */
  ready: boolean;
  signedIn: boolean;
  /** Null while loading or signed out; `me.profile` is null until a nickname is chosen. */
  me: Me | null;
  refresh: () => Promise<void>;
  /** Opens the sign-in dialog, the choice of a nickname, or the profile; whichever is next. */
  open: (reason?: string) => void;
}

const AccountContext = createContext<Account>({ ready: false, signedIn: false, me: null, refresh: async () => {}, open: () => {} });
export const useAccount = () => useContext(AccountContext);

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const user = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const m = await api.me();
      setMe(m);
      // A new account first needs a nickname.
      if (!m.profile) setView('account');
    } catch (e) {
      // The account was deleted elsewhere: forget the rest of the session.
      if (e instanceof ApiFail && e.status === 401) void supabase?.auth.signOut({ scope: 'local' });
    }
  }, []);

  /** `id` of the signed-in account, null after signing out. */
  const signed = useCallback(
    (id: string | null, mail: string | null) => {
      setEmail(mail);
      if (user.current === id) return;
      user.current = id;
      setMe(null);
      if (id) void refresh();
    },
    [refresh],
  );

  const devRefresh = useCallback(() => signed(devAccount(), devAccount() && 'vývojársky účet'), [signed]);

  useEffect(() => {
    if (!supabase) {
      devRefresh();
      setReady(true);
      return;
    }
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // Supabase holds a lock during this callback, so its other calls must wait until it returns.
      setTimeout(() => {
        signed(session?.user.id ?? null, session?.user.email ?? null);
        if (event === 'INITIAL_SESSION') setReady(true);
      }, 0);
    });
    if (oauthReturn)
      void supabase.auth.initialize().then(({ error }) => {
        const url = new URL(location.href);
        if (!error && !url.searchParams.has('error')) return;
        history.replaceState(history.state, '', url.pathname);
        setFailed('Prihlásenie sa nedokončilo. Skús to znova.');
        setView('signin');
      });
    return () => data.subscription.unsubscribe();
  }, [signed, devRefresh]);

  const signedIn = email !== null;
  const open = useCallback(
    (why?: string) => {
      setReason(why ?? null);
      setFailed(null);
      setView(signedIn ? 'account' : 'signin');
    },
    [signedIn],
  );
  const close = useCallback(() => setView(null), []);
  const value = useMemo(() => ({ ready, signedIn, me, refresh, open }), [ready, signedIn, me, refresh, open]);

  return (
    <AccountContext.Provider value={value}>
      {children}
      {view === 'account' && signedIn && me && !me.profile && <NicknameDialog onDone={(m) => (setMe(m), setView(null))} onClose={close} />}
      {view === 'account' && signedIn && me?.profile && (
        <ProfileDialog
          me={me}
          email={email}
          onChange={setMe}
          onClose={close}
          onSignedOut={() => {
            setView(null);
            if (DEV_ACCOUNTS) devRefresh();
          }}
        />
      )}
      {view && view !== 'account' && (
        <SignInDialog
          view={view}
          setView={setView}
          reason={reason}
          failed={failed}
          onClose={close}
          onDone={() => {
            // The profile (or the choice of a nickname) is loaded by the auth listener.
            setView(null);
            if (DEV_ACCOUNTS) devRefresh();
          }}
        />
      )}
    </AccountContext.Provider>
  );
}

/** Button that shows who is signed in, or leads to signing in. */
export function AccountButton() {
  const { ready, signedIn, me, open } = useAccount();
  return (
    <button className="small account-btn" disabled={!ready || (signedIn && !me)} onClick={() => open()}>
      {!signedIn ? (
        'Prihlásiť sa'
      ) : me?.profile ? (
        <>
          <span className="account-name">{me.profile.name}</span> <span className="nowrap">{me.profile.rating} ELO</span>
        </>
      ) : (
        'Vybrať prezývku'
      )}
    </button>
  );
}

const LOGO: Record<Provider, React.ReactNode> = {
  google: (
    <svg viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  ),
  facebook: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path fill="#fff" d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
    </svg>
  ),
  apple: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#000"
        d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"
      />
    </svg>
  ),
};
const PROVIDER_NAME: Record<Provider, string> = { google: 'Google', facebook: 'Facebook', apple: 'Apple' };

const TITLE: Record<Exclude<View, 'account'>, string> = {
  signin: 'Prihlásenie',
  signup: 'Nový účet',
  code: 'Overenie e-mailu',
  forgot: 'Zabudnuté heslo',
  reset: 'Nové heslo',
};
const MIN_PASSWORD = 8;

function SignInDialog({
  view,
  setView,
  reason,
  failed,
  onClose,
  onDone,
}: {
  view: Exclude<View, 'account'>;
  setView: (v: View) => void;
  reason: string | null;
  failed: string | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(failed);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [providers, setProviders] = useState<Provider[]>([]);
  useEffect(() => {
    let on = true;
    void enabledProviders().then((p) => on && setProviders(p));
    return () => {
      on = false;
    };
  }, []);

  const go = (v: View) => {
    setError(null);
    setInfo(null);
    setCode('');
    setView(v);
  };
  /** Runs one step; shows the returned text as an error. */
  const run = async (step: () => Promise<string | null>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    setError(await step().catch(() => 'Nepodarilo sa spojiť so serverom. Skús to znova.'));
    setBusy(false);
  };
  const back = () => location.origin + location.pathname;

  const submit = () =>
    run(async () => {
      const mail = email.trim();
      if (!supabase) {
        if (!DEV_ACCOUNTS) return 'Prihlasovanie nie je nastavené.';
        await devSignIn(mail);
        onDone();
        return null;
      }
      const { auth } = supabase;
      if (view === 'signin') {
        const { error: e } = await auth.signInWithPassword({ email: mail, password });
        if (e?.code === 'email_not_confirmed') {
          await auth.resend({ type: 'signup', email: mail });
          go('code');
          return null;
        }
        if (e) return authMessage(e);
        onDone();
      } else if (view === 'signup') {
        const { data, error: e } = await auth.signUp({ email: mail, password, options: { emailRedirectTo: back() } });
        if (e) return authMessage(e);
        if (data.session) onDone();
        else go('code');
      } else if (view === 'code') {
        const { error: e } = await auth.verifyOtp({ email: mail, token: code.trim(), type: 'email' });
        if (e) return authMessage(e);
        onDone();
      } else if (view === 'forgot') {
        const { error: e } = await auth.resetPasswordForEmail(mail, { redirectTo: back() });
        if (e) return authMessage(e);
        setPassword('');
        go('reset');
      } else {
        // The code works once: after a refused password only the password is sent again.
        const { data } = await auth.getSession();
        if (!data.session) {
          const { error: e } = await auth.verifyOtp({ email: mail, token: code.trim(), type: 'recovery' });
          if (e) return authMessage(e);
        }
        const { error: e } = await auth.updateUser({ password });
        if (e && e.code !== 'same_password') return authMessage(e);
        onDone();
      }
      return null;
    });

  const resend = () =>
    run(async () => {
      const mail = email.trim();
      const { error: e } =
        view === 'code'
          ? await supabase!.auth.resend({ type: 'signup', email: mail })
          : await supabase!.auth.resetPasswordForEmail(mail, { redirectTo: back() });
      if (e) return authMessage(e);
      setInfo('Nový kód je na ceste.');
      return null;
    });

  const oauth = (provider: Provider) =>
    run(async () => {
      const { error: e } = await supabase!.auth.signInWithOAuth({ provider, options: { redirectTo: back() } });
      return e ? authMessage(e) : null;
    });

  const withCode = view === 'code' || view === 'reset';
  const withPassword = view === 'signin' || view === 'signup' || view === 'reset';
  const newPassword = view === 'signup' || view === 'reset';
  const label = { signin: 'Prihlásiť sa', signup: 'Vytvoriť účet', code: 'Overiť', forgot: 'Poslať kód', reset: 'Uložiť heslo' }[view];

  return (
    <Modal title={TITLE[view]} onClose={onClose} narrow>
      {reason && (view === 'signin' || view === 'signup') && <p className="auth-text">{tie(reason)}</p>}
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
      {info && <div className="muted">{info}</div>}
      {(view === 'signin' || view === 'signup') && providers.length > 0 && (
        <>
          <div className={`providers${providers.length > 2 ? ' three' : ''}`}>
            {providers.map((p) => (
              <button key={p} type="button" className={`provider ${p}`} disabled={busy} onClick={() => oauth(p)}>
                {LOGO[p]} {PROVIDER_NAME[p]}
              </button>
            ))}
          </div>
          <div className="home-or muted">alebo e-mailom</div>
        </>
      )}
      {view === 'code' && (
        <p className="auth-text">
          Na adresu <strong>{email.trim()}</strong> sme poslali kód. Ak už na ňu účet máš, kód nepríde. Stačí sa prihlásiť.
        </p>
      )}
      {view === 'forgot' && <p className="auth-text">Pošleme ti kód, ktorým si nastavíš nové heslo.</p>}
      {view === 'reset' && (
        <p className="auth-text">
          Ak má <strong>{email.trim()}</strong> účet, prišiel na túto adresu kód.
        </p>
      )}
      <form
        className="col"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        {!withCode && (
          <label className="field">
            <span>E-mail</span>
            <input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
        )}
        {withCode && (
          <label className="field">
            <span>Kód z e-mailu</span>
            <input
              className="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              pattern="\s*[0-9]{6,10}\s*"
              title="Číselný kód z e-mailu"
              maxLength={12}
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </label>
        )}
        {withPassword && (
          <label className="field">
            <span>
              {view === 'reset' ? 'Nové heslo' : 'Heslo'}
              {newPassword && <span className="muted"> · aspoň {MIN_PASSWORD} znakov</span>}
            </span>
            <input
              type="password"
              autoComplete={newPassword ? 'new-password' : 'current-password'}
              required
              minLength={newPassword ? MIN_PASSWORD : undefined}
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        )}
        <button className="primary" disabled={busy}>
          {label}
        </button>
      </form>
      <div className="auth-links">
        {view === 'signin' && (
          <>
            <button type="button" className="link" onClick={() => go('signup')}>
              Vytvoriť účet
            </button>
            <button type="button" className="link" onClick={() => go('forgot')}>
              Zabudnuté heslo
            </button>
          </>
        )}
        {view !== 'signin' && (
          <button type="button" className="link" onClick={() => go('signin')}>
            Späť na prihlásenie
          </button>
        )}
        {withCode && (
          <button type="button" className="link" disabled={busy} onClick={resend}>
            Poslať nový kód
          </button>
        )}
        {view === 'signup' && (
          <Link className="link" href="/sukromie" target="_blank">
            Ochrana súkromia
          </Link>
        )}
      </div>
    </Modal>
  );
}

function NicknameForm({ initial, label, onDone }: { initial: string; label: string; onDone: (m: Me) => void }) {
  const [name, setName] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="col"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          onDone(await api.setNickname(name));
        } catch (err) {
          setError((err as Error).message);
        }
        setBusy(false);
      }}
    >
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
      <label className="field">
        <span>Prezývka</span>
        <span className="row" style={{ flexWrap: 'nowrap' }}>
          <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={20} autoComplete="nickname" />
          <button className="primary" disabled={busy || !name.trim() || name.trim() === initial}>
            {label}
          </button>
        </span>
      </label>
    </form>
  );
}

function NicknameDialog({ onDone, onClose }: { onDone: (m: Me) => void; onClose: () => void }) {
  return (
    <Modal title="Vyber si prezývku" onClose={onClose} narrow>
      <p className="auth-text">{tie('Pod prezývkou ťa uvidia ostatní v hodnotených hrách a v rebríčku. Neskôr sa dá zmeniť.')}</p>
      <NicknameForm initial="" label="Uložiť" onDone={onDone} />
    </Modal>
  );
}

const day = (iso: string) => new Date(iso).toLocaleDateString('sk', { day: 'numeric', month: 'numeric', year: 'numeric' });
export const signedDelta = (d: number) => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '0');
export const deltaClass = (d: number) => (d > 0 ? 'pts-up' : d < 0 ? 'pts-down' : 'pts-zero');

function ProfileDialog({
  me,
  email,
  onChange,
  onClose,
  onSignedOut,
}: {
  me: Me;
  email: string | null;
  onChange: (m: Me) => void;
  onClose: () => void;
  onSignedOut: () => void;
}) {
  const [step, setStep] = useState<'view' | 'delete'>('view');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const p = me.profile!;
  const signOut = async () => {
    setBusy(true);
    // Only this device; a deleted account has no session left on the server.
    if (supabase) await supabase.auth.signOut({ scope: 'local' });
    else await devSignIn(null);
    onSignedOut();
  };
  if (step === 'delete')
    return (
      <Modal title="Zmazať účet?" onClose={onClose} narrow>
        {error && <div className="error">{error}</div>}
        <p className="auth-text">
          {tie('Natrvalo sa zmaže tvoj e-mail, prezývka aj ELO. V odohraných hrách ostane iba výsledok bez mena. Nedá sa to vrátiť.')}
        </p>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button disabled={busy} onClick={() => setStep('view')}>
            Nechať účet
          </button>
          <button
            className="danger"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await api.deleteAccount();
                await signOut();
              } catch (e) {
                setError((e as Error).message);
                setBusy(false);
              }
            }}
          >
            Zmazať natrvalo
          </button>
        </div>
      </Modal>
    );
  return (
    <Modal title="Tvoj účet" onClose={onClose} narrow>
      <NicknameForm key={p.name} initial={p.name} label="Zmeniť" onDone={onChange} />
      <div className="stats">
        <span>
          <strong>{p.rating}</strong> ELO
        </span>
        <span>
          <strong>{me.place ? `${me.place}.` : '–'}</strong> miesto
        </span>
        <span>
          <strong>{p.games}</strong> odohrané
        </span>
        <span>
          <strong>{p.wins}</strong> výhry
        </span>
      </div>
      {me.history.length > 0 ? (
        <div className="history">
          {me.history.map((h, i) => (
            <div key={i}>
              <span className="muted">{day(h.at)}</span>
              <span>{h.place}. miesto</span>
              <span className="muted">{h.points} b.</span>
              <strong className={deltaClass(h.delta)}>{signedDelta(h.delta)}</strong>
            </div>
          ))}
        </div>
      ) : (
        <p className="auth-text muted">{tie('Po prvej hodnotenej hre tu uvidíš výsledky a poradie v rebríčku.')}</p>
      )}
      <div className="account-foot">
        <span className="muted">{email}</span>
        <div className="row">
          <button className="small" disabled={busy} onClick={signOut}>
            Odhlásiť sa
          </button>
          <button className="small" disabled={busy} onClick={() => setStep('delete')}>
            Zmazať účet
          </button>
          <Link className="link" href="/sukromie" onClick={onClose}>
            Ochrana súkromia
          </Link>
        </div>
      </div>
    </Modal>
  );
}
