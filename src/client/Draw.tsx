'use client';

// The draw of parties before the campaign: orientation cards flip, then everybody sees who is who.

import { useContext, useEffect, useState } from 'react';
import { deckCards } from '@/engine/cards';
import { ORIENTATIONS, comboName, isCenter, spectrum, type Combo, type Dir, type OrientationId } from '@/engine/orientations';
import type { PlayerView, PublicPlayer } from '@/engine/view';
import { BOT_LEVEL_NAME, type BotLevel } from './api';
import { BotBadge } from './Chat';
import { PhoneContext, Timer, tie, type Act } from './shared';
import { CardView, DIR_COLOR, Figure, Modal, comboEdge, goalImage, playerColor } from './ui';

/** What is already face up: nothing, economic cards, social cards, the parties with their traits. */
export type Reveal = 0 | 1 | 2 | 3;

const FLIP_GAP_MS = 350;
const FLIP_MS = 600;

const PROMISES: Record<Dir, string> = { L: 'ľavicové', R: 'pravicové', K: 'konzervatívne', P: 'progresívne', CE: 'stredové', US: 'umiernené' };
const DIRECTION: Record<Dir, string> = {
  L: 'ľavica',
  R: 'pravica',
  K: 'konzervatívny smer',
  P: 'progresívny smer',
  CE: 'stred',
  US: 'umiernený smer',
};

function useReveal(players: number, at: number | undefined, clockOffset: number, forced: Reveal | undefined) {
  const round = players * FLIP_GAP_MS + FLIP_MS + 500;
  const [step, setStep] = useState<Reveal>(() => {
    // Came later (reload, reconnect): no animation, straight to the result.
    const late = at === undefined || Date.now() + clockOffset - at > 2 * round + 2000;
    return late || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 3 : 0;
  });
  useEffect(() => {
    if (forced !== undefined || step === 3) return;
    const id = setTimeout(() => setStep((s) => Math.min(3, s + 1) as Reveal), step === 0 ? 900 : round);
    return () => clearTimeout(id);
  }, [step, round, forced]);
  return [forced ?? step, () => setStep(3)] as const;
}

function statusLine(reveal: Reveal, choosing: boolean, phone: boolean): string {
  if (reveal === 0) return 'Každá strana dostane dve orientácie.';
  if (reveal === 1) return 'Ekonomická orientácia: ľavica, stred alebo pravica.';
  if (reveal === 2) return phone ? 'Spoločenská orientácia.' : 'Spoločenská orientácia: konzervatívna, umiernená alebo progresívna.';
  if (choosing) return 'Vyber si tretiu orientáciu.';
  return phone ? 'Ťuknutím na stranu uvidíš jej cieľ a karty.' : 'Pozri si, kto je kto. Kliknutím na stranu uvidíš jej cieľ a karty.';
}

export function DrawScreen({
  g,
  me,
  act,
  bots,
  clockOffset,
  side,
  reveal: forced,
  controls = true,
}: {
  g: PlayerView;
  me: PublicPlayer | null;
  act: Act;
  bots: Record<string, BotLevel>;
  clockOffset: number;
  /** Right column on a computer (chat). */
  side: React.ReactNode;
  /** Set from outside instead of the timed animation (tutorial). */
  reveal?: Reveal;
  controls?: boolean;
}) {
  const phone = useContext(PhoneContext);
  const [reveal, skip] = useReveal(g.players.length, g.setup?.at, clockOffset, forced);
  const [open, setOpen] = useState<string | null>(null);
  const ready = g.setup?.ready ?? [];
  const choosing = !!me && me.extraOptions.length > 0;
  const opened = g.players.find((p) => p.id === open);

  const bar = controls && (
    <div className="row draw-ready">
      <span className="muted nowrap">
        Pripravení {ready.length}/{g.players.length}
      </span>
      {me &&
        (reveal < 3 ? (
          <button onClick={skip}>Preskočiť</button>
        ) : ready.includes(me.id) ? (
          <button disabled>Čaká sa na ostatných…</button>
        ) : (
          <button className="primary" disabled={choosing} onClick={() => act({ type: 'ready', ready: true })}>
            Začať kampaň
          </button>
        ))}
    </div>
  );

  return (
    <div className={`gx draw${phone ? ' phone' : ''}`}>
      <header className="panel gx-top">
        <div className="col" style={{ gap: 0, minWidth: 0 }}>
          <h2>Žrebovanie strán</h2>
          <span className="muted gx-status">{tie(statusLine(reveal, choosing, phone))}</span>
        </div>
        <div className="row" style={{ flexWrap: 'nowrap', gap: 12 }}>
          {!phone && bar}
          <Timer />
        </div>
      </header>
      <section className="parties" style={{ '--n': g.players.length } as React.CSSProperties}>
        {g.players.map((p, i) => (
          <Party key={p.id} g={g} p={p} me={me} index={i} reveal={reveal} level={bots[p.id]} onOpen={() => setOpen(p.id)} />
        ))}
      </section>
      {phone ? bar : <aside className="gx-side">{side}</aside>}

      {choosing && reveal === 3 && (
        <Modal title="Vyber si tretiu orientáciu" minimizable aside={<Timer small />}>
          <span className="muted">Hráte v troch, preto si každý pridá ešte jeden balíček kariet vo svojom smere.</span>
          <div className="row" style={{ justifyContent: 'center', alignItems: 'flex-start', gap: 16 }}>
            {me.extraOptions.map((o) => (
              <div key={o} className="col" style={{ alignItems: 'center' }}>
                <CardView src={`/cards/${o}/0.webp`} width={phone ? 130 : 180} onClick={() => act({ type: 'chooseExtra', orientation: o })} />
                <button onClick={() => act({ type: 'chooseExtra', orientation: o })}>{ORIENTATIONS[o].name}</button>
              </div>
            ))}
          </div>
        </Modal>
      )}
      {opened && reveal === 3 && <PartyDialog p={opened} mine={opened.id === me?.id} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** One orientation card: face down until its turn, then it flips. */
function Flip({ id, up, delay }: { id: OrientationId | null; up: boolean; delay: number }) {
  return (
    <span className={`flip${up && id ? ' up' : ''}`} style={{ '--d': `${delay}ms` } as React.CSSProperties}>
      <span className="flip-in">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/ui/back.webp" alt={up ? '' : 'Karta lícom dolu'} draggable={false} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {id && <img className="face" src={`/cards/${id}/0.webp`} alt={up ? ORIENTATIONS[id].name : ''} draggable={false} />}
      </span>
    </span>
  );
}

function Party({
  g,
  p,
  me,
  index,
  reveal,
  level,
  onOpen,
}: {
  g: PlayerView;
  p: PublicPlayer;
  me: PublicPlayer | null;
  index: number;
  reveal: Reveal;
  level?: BotLevel;
  onOpen: () => void;
}) {
  const delay = index * FLIP_GAP_MS;
  const mine = p.id === me?.id;
  const third = g.players.length === 3;
  const known = reveal === 3;
  return (
    <button
      className={`party${mine ? ' mine' : ''}${known ? ' known' : ''}`}
      data-player={p.id}
      style={{ '--pc': playerColor(g.players, p.id), '--edge': comboEdge(p.combo), '--k': third ? 3 : 2 } as React.CSSProperties}
      onClick={onOpen}
      disabled={!known}
    >
      <span className="party-who">
        <Figure color={playerColor(g.players, p.id)} size={20} />
        <strong>{p.name}</strong>
        <span className="party-tag">
          {mine ? <span className="badge">TVOJA STRANA</span> : level ? <BotBadge level={BOT_LEVEL_NAME[level]} /> : <span className="muted">súper</span>}
        </span>
      </span>
      <span className="party-cards">
        <Flip id={p.econ} up={reveal >= 1} delay={reveal === 1 ? delay : 0} />
        <Flip id={p.social} up={reveal >= 2} delay={reveal === 2 ? delay : 0} />
        {third && <Flip id={p.extra} up={known} delay={0} />}
      </span>
      <span className="party-info" aria-hidden={!known}>
        <strong className="party-name">{comboName(p.combo)}</strong>
        <Traits p={p} />
        {me && !mine && <Relation mine={me} other={p} />}
      </span>
      <MiniSpectrum combo={p.combo} />
      <span className="party-mottos">
        {[p.econ, p.social, p.extra].filter((o) => o !== null).map((o) => (
          <span key={o}>
            <strong>{ORIENTATIONS[o].name}:</strong> {tie(ORIENTATIONS[o].motto)}
          </span>
        ))}
      </span>
    </button>
  );
}

const Swatch = ({ dir }: { dir: Dir }) => <span className="swatch" style={{ background: DIR_COLOR[dir] }} />;

/** Which promises of others bring points for a yes vote, and which cost them. */
function Traits({ p }: { p: PublicPlayer }) {
  const line = (cls: string, sign: string, label: string, dirs: Dir[]) => (
    <span className="trait">
      <span className="muted trait-label">{label}</span>
      <span className="trait-dirs">
        <strong className={cls}>{sign}</strong>
        <span>
          {dirs.map((d) => (
            <span key={d} className="nowrap">
              <Swatch dir={d} /> {PROMISES[d]}
            </span>
          ))}
        </span>
      </span>
    </span>
  );
  return (
    <span className="traits">
      {line('pts-up', '+', 'Získava body za sľuby', p.goal.gain)}
      {line('pts-down', '−', 'Stráca body za sľuby', p.goal.lose)}
    </span>
  );
}

/** What a rival has in common with me: a hint for the coalition. */
function Relation({ mine, other }: { mine: PublicPlayer; other: PublicPlayer }) {
  const same = other.goal.gain.filter((d) => mine.goal.gain.includes(d));
  const against = other.goal.gain.filter((d) => mine.goal.lose.includes(d));
  return (
    <span className="relation">
      {same.length > 0 && <span className="pts-up">Zhoda s tebou: {same.map((d) => DIRECTION[d]).join(' a ')}</span>}
      {against.length > 0 && <span className="pts-down">Proti tebe: {against.map((d) => DIRECTION[d]).join(' a ')}</span>}
      {!same.length && !against.length && <span className="muted">S tebou bez zhody aj bez rozporu</span>}
    </span>
  );
}

/** The 15 board cells where the party can win voters. */
export function MiniSpectrum({ combo }: { combo: Combo }) {
  const cells = new Set(spectrum(combo));
  return (
    <span className="mini-spec" title="Políčka, na ktorých strana získava voličov" style={{ '--edge': comboEdge(combo) } as React.CSSProperties}>
      {Array.from({ length: 25 }, (_, i) => (
        <span key={i} className={cells.has(i) ? 'in' : ''} />
      ))}
    </span>
  );
}

/** Goal card and decks of one party. */
function PartyDialog({ p, mine, onClose }: { p: PublicPlayer; mine: boolean; onClose: () => void }) {
  const decks = [p.econ, p.social, p.extra].filter((o) => o !== null);
  return (
    <Modal title={`${comboName(p.combo)} · ${mine ? 'tvoja strana' : p.name}`} onClose={onClose} wide>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="party-goal" src={goalImage(p.combo)} alt="Cieľová karta" />
      {decks.some((o) => isCenter(ORIENTATIONS[o].dir)) && (
        <span className="muted">Sivé sľuby (stred, umiernení) prinášajú body iba majiteľovi.</span>
      )}
      {decks.map((o) => (
        <div key={o} className="col" style={{ gap: 6 }}>
          <span>
            <Swatch dir={ORIENTATIONS[o].dir} /> <strong>{ORIENTATIONS[o].name}</strong> <span className="muted">· {tie(ORIENTATIONS[o].motto)}</span>
          </span>
          <div className="party-deck">
            {deckCards(o).map((id) => (
              <CardView key={id} id={id} />
            ))}
          </div>
        </div>
      ))}
    </Modal>
  );
}
