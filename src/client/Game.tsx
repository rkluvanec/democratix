'use client';

import Link from 'next/link';
import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { CARD_BY_ID, TARGET_RULE, type CardDef, type Effect, type EffectOp } from '@/engine/cards';
import type { Action, PlayParams } from '@/engine/engine';
import { ORIENTATIONS, comboName, spectrum, type Combo } from '@/engine/orientations';
import type { LastPlay, LogEntry, VoteOutcome } from '@/engine/state';
import type { PlayerView, PublicPlayer } from '@/engine/view';
import { BOT_LEVEL_NAME, type BotLevel, type ChatMessage } from './api';
import { BotBadge, Chat } from './Chat';
import { CardView, ComboBadge, DIR_COLOR, Figure, Modal, PlayerChip, ZoomContext, goalImage, playerColor } from './ui';

type Act = (a: Action) => Promise<void>;

interface Props {
  g: PlayerView;
  act: Act;
  clockOffset: number;
  chat: ChatMessage[];
  bots: Record<string, BotLevel>;
  sendChat: ((text: string) => Promise<boolean>) | null;
  spectator?: boolean;
  /** Ended game: return the room to its lobby (null for spectators). */
  onLobby?: (() => Promise<void>) | null;
}

const PHASE_NAME: Record<string, string> = {
  setup: 'Príprava pred hrou',
  campaign: 'Predvolebná kampaň',
  coalition: 'Voľby a koalícia',
  government: 'Vládne obdobie',
  ended: 'Koniec hry',
};
const STEP_NAME: Record<string, string> = {
  committees: 'Parlamentné výbory',
  briefing: 'Tlačový brífing',
  caucus: 'Poslanecké grémium',
  voting: 'Parlament hlasuje',
  result: 'Výsledok hlasovania',
};
const STEP_HINT: Record<string, string> = {
  committees: 'Rozmiestni poslancov na sľuby a opozičné aktivity, potom klikni Hotovo.',
  briefing: 'Opozícia odhaľuje svoje aktivity a vyhodnocuje ich.',
  caucus: 'Premiér určuje poradie hlasovania o pripravených sľuboch.',
  voting: 'Hlasuje sa o sľuboch. Počas hlasovania sa nediskutuje!',
  result: 'Kto ako hlasoval a kto za to získava alebo stráca body.',
};

/** Seconds left on the current deadline (shared with dialogs). */
const SecsContext = createContext<number | null>(null);

function useCountdown(deadline: number | null, offset: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  if (deadline === null) return null;
  return Math.max(0, Math.ceil((deadline - (now + offset)) / 1000));
}

function Timer({ small }: { small?: boolean }) {
  const secs = useContext(SecsContext);
  if (secs === null) return null;
  return (
    <span className={`timer${secs <= 10 ? ' low' : ''}`} style={small ? { fontSize: 18, minWidth: 0 } : undefined}>
      {secs}s
    </span>
  );
}

const byId = (g: PlayerView, id: string) => g.players.find((p) => p.id === id)!;
const voters = (g: PlayerView, id: string) => g.board.filter((c) => c === id).length;
const toggle = (arr: number[], i: number) => (arr.includes(i) ? arr.filter((x) => x !== i) : [...arr, i]);
const plural = (n: number, one: string, few: string, many: string) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);

const NB = '\u00a0';
/**
 * Slovak typography for wrapped text: a one-letter word (v, k, s, z, a, i, o, u) never ends a line,
 * and a number stays on the line of the word next to it ("11 kariet", "ťaháš 1", "6 b.").
 */
export function tie(text: string): string {
  return text
    .replace(/(^|[\s(])([aikosuvzAIKOSUVZ])\s+/g, `$1$2${NB}`)
    .replace(/(\d)\s+(?=\S)/g, `$1${NB}`)
    .replace(/(\S)\s+(?=\d+[.,:;!?)…]*(\s|$))/g, `$1${NB}`);
}

/** Players who are expected to act now, with a short label. */
function actingPlayers(g: PlayerView): Map<string, string> {
  const m = new Map<string, string>();
  const live = g.players.filter((p) => !p.eliminated);
  if (g.phase === 'setup') for (const p of g.players) if (p.extraOptions.length && !p.extra) m.set(p.id, 'VYBERÁ');
  if (g.phase === 'campaign') {
    const cs = g.campaign!;
    if (cs.pending) m.set(cs.pending.player, 'VYBERÁ');
    else m.set(g.players[cs.current]!.id, 'NA ŤAHU');
  }
  if (g.phase === 'coalition') {
    const cs = g.coalition!;
    if (!cs.proposal) m.set(cs.order[cs.idx]!, 'NAVRHUJE');
    else for (const id of cs.proposal.members) if (!(id in cs.proposal.votes)) m.set(id, 'HLASUJE');
  }
  if (g.phase === 'government') {
    const gov = g.gov!;
    for (const p of live) {
      if (gov.step === 'committees' && !gov.ready.includes(p.id)) m.set(p.id, 'ROZMIESTŇUJE');
      if (gov.step === 'briefing' && gov.pendingRemovals.includes(p.id)) m.set(p.id, 'KRITIZUJE');
      if (gov.step === 'caucus' && p.premier) m.set(p.id, 'URČUJE PORADIE');
      if (gov.step === 'voting' && !gov.voted.includes(p.id)) m.set(p.id, 'HLASUJE');
    }
  }
  return m;
}

function statusText(g: PlayerView): string {
  const name = (id: string) => (id === g.me ? 'ty' : byId(g, id).name);
  if (g.phase === 'setup') return 'Hráči si vyberajú tretiu orientáciu.';
  if (g.phase === 'campaign') {
    const cs = g.campaign!;
    const pend = cs.pending;
    if (pend) {
      const who = byId(g, pend.player).name;
      if (pend.type === 'removeOwn') return `${who} vyberá ${pend.count} ${plural(pend.count, 'voliča', 'voličov', 'voličov')} na odstránenie…`;
      if (pend.type === 'autoVoter') return `${who} umiestňuje voliča…`;
      return `${who} prezerá svoj balíček…`;
    }
    const cur = g.players[cs.current]!;
    return cur.id === g.me ? 'Si na ťahu.' : `Na ťahu: ${cur.name}`;
  }
  if (g.phase === 'coalition') {
    const cs = g.coalition!;
    if (cs.proposal) return `${byId(g, cs.proposal.by).name} navrhuje koalíciu – hlasujú partneri.`;
    return `Koalíciu navrhuje: ${name(cs.order[cs.idx]!)} (kolo ${Math.min(cs.round, 2)}/2)`;
  }
  if (g.phase === 'government') return STEP_HINT[g.gov!.step]!;
  return '';
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

/** Phones and narrow windows held upright get their own layout: board, hand and players on one screen, the rest in drawers. */
const PHONE_QUERY = '(orientation: portrait) and (max-width: 900px)';
const PhoneContext = createContext(false);

function usePhone() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(PHONE_QUERY);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false,
  );
}

/** Chat messages from others that arrived while the chat drawer was closed. */
function useUnread(chat: ChatMessage[], me: string | null, open: boolean) {
  const lastId = chat.at(-1)?.id ?? 0;
  const [seen, setSeen] = useState(lastId);
  useEffect(() => {
    if (open) setSeen(lastId);
  }, [open, lastId]);
  return open ? 0 : chat.filter((m) => m.id > seen && m.from !== me).length;
}

function phoneTitle(g: PlayerView): string {
  switch (g.phase) {
    case 'campaign':
      return `Kampaň · ${g.board.filter(Boolean).length}/15 voličov`;
    case 'government':
      return g.gov ? `Rok ${g.gov.year} · ${STEP_NAME[g.gov.step]}` : 'Vládne obdobie';
    case 'coalition':
      return 'Voľby a koalícia';
    default:
      return PHASE_NAME[g.phase] ?? '';
  }
}

export function Game({ g, act, clockOffset, chat, bots, sendChat, spectator, onLobby }: Props) {
  const me = g.players.find((p) => p.id === g.me) ?? null;
  const secs = useCountdown(g.deadline, clockOffset);
  const [zoom, setZoom] = useState<string | null>(null);
  const [help, setHelp] = useState(false);
  const acting = actingPlayers(g);
  const queue = usePlayQueue(g.campaign?.plays, g.me);
  const phone = usePhone();
  const [drawer, setDrawer] = useState<'players' | 'info' | null>(null);
  const unread = useUnread(chat, g.me, drawer === 'info');

  const goal = me && (
    <div className="panel goal">
      <h3>Tvoja strana</h3>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={goalImage(me.combo)} alt="Cieľová karta" onClick={() => setZoom(goalImage(me.combo))} />
    </div>
  );
  const chatPanel = (
    <Chat
      fill
      chat={chat}
      players={g.players}
      send={sendChat}
      disabled={g.phase === 'government' && g.gov?.step === 'voting' ? 'Počas hlasovania sa nediskutuje' : undefined}
    />
  );
  const main = (
    <section className="gx-main">
      {g.phase === 'setup' && <Setup g={g} me={me} act={act} />}
      {g.phase === 'campaign' && <Campaign g={g} me={me} act={act} spot={queue.current} skipSpot={queue.skip} />}
      {g.phase === 'coalition' && <Coalition g={g} me={me} act={act} />}
      {g.phase === 'government' && <Government g={g} me={me} act={act} acting={acting} />}
      {g.phase === 'ended' && <Ended g={g} onLobby={onLobby ?? null} />}
    </section>
  );

  return (
    <SecsContext.Provider value={secs}>
      <ZoomContext.Provider value={setZoom}>
        <PhoneContext.Provider value={phone}>
          {phone ? (
            <div className="gx phone">
              <header className="panel gx-top">
                <div className="col" style={{ gap: 0, minWidth: 0 }}>
                  <h2>
                    {phoneTitle(g)}
                    {spectator && (
                      <span className="badge" style={{ marginLeft: 6, verticalAlign: 'middle' }}>
                        DIVÁK
                      </span>
                    )}
                  </h2>
                  <span className="muted gx-status">
                    {g.phase === 'campaign' && g.campaign!.dir === -1 && (
                      <span className="badge" style={{ marginRight: 5, fontSize: 9, padding: '0 5px', verticalAlign: 1 }}>
                        OPAČNE
                      </span>
                    )}
                    {tie(statusText(g))}
                  </span>
                </div>
                <div className="row" style={{ flexWrap: 'nowrap', gap: 6 }}>
                  <Timer />
                  <button className="icon-btn" onClick={() => setDrawer('players')} aria-label="Hráči a tvoja strana" title="Hráči a tvoja strana">
                    <IconPlayers />
                  </button>
                  <button className="icon-btn" onClick={() => setDrawer('info')} aria-label="Chat a priebeh hry" title="Chat a priebeh hry">
                    <IconChat />
                    {unread > 0 && <span className="dot">{unread}</span>}
                  </button>
                </div>
              </header>
              {g.phase !== 'government' && <PlayerStrip g={g} bots={bots} acting={acting} onOpen={() => setDrawer('players')} />}
              {main}
            </div>
          ) : (
            <div className="gx">
              <header className="panel gx-top">
                <div className="col" style={{ gap: 0, minWidth: 0 }}>
                  <h2>
                    {PHASE_NAME[g.phase]}
                    {g.phase === 'government' && g.gov ? ` · ${STEP_NAME[g.gov.step]}` : ''}
                  </h2>
                  <span className="muted gx-status">{tie(statusText(g))}</span>
                </div>
                <div className="row" style={{ flexWrap: 'nowrap', gap: 12 }}>
                  {spectator && <span className="badge">DIVÁK</span>}
                  {g.phase === 'campaign' && g.campaign!.dir === -1 && <span className="badge">OPAČNÉ PORADIE</span>}
                  {g.phase === 'campaign' && (
                    <span style={{ whiteSpace: 'nowrap' }}>
                      Voliči na plániku <strong style={{ fontSize: 20 }}>{g.board.filter(Boolean).length}</strong>/15
                    </span>
                  )}
                  {g.phase === 'government' && g.gov && <YearTrack year={g.gov.year} />}
                  {g.phase === 'campaign' && (
                    <button className="small" onClick={() => setHelp(true)}>
                      Pomôcky
                    </button>
                  )}
                  <Timer />
                </div>
              </header>

              <aside className="gx-side">
                <Players g={g} bots={bots} acting={acting} />
                {goal}
              </aside>

              {main}

              <aside className="gx-side">
                {g.phase === 'government' && <LastVote g={g} />}
                {chatPanel}
                <GameLog g={g} />
              </aside>
            </div>
          )}

          {phone && drawer === 'players' && (
            <Drawer side="left" title="Hráči" onClose={() => setDrawer(null)}>
              <Players g={g} bots={bots} acting={acting} />
              {goal}
              {g.phase === 'campaign' && (
                <button className="small" style={{ alignSelf: 'flex-start' }} onClick={() => setHelp(true)}>
                  Pomôcky
                </button>
              )}
            </Drawer>
          )}
          {phone && drawer === 'info' && (
            <Drawer side="right" title="Chat a priebeh hry" onClose={() => setDrawer(null)}>
              {g.phase === 'government' && <LastVote g={g} />}
              {chatPanel}
              <GameLog g={g} />
            </Drawer>
          )}

          {zoom && (
            <Modal title="" onClose={() => setZoom(null)} wide>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={zoom} alt="" style={{ maxWidth: '100%', maxHeight: '75dvh', objectFit: 'contain', alignSelf: 'center', borderRadius: 12 }} />
            </Modal>
          )}
          {help && (
            <Modal title="Pomôcky" onClose={() => setHelp(false)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/ui/pomocky.webp" alt="Pomôcky" style={{ maxWidth: '100%', maxHeight: '75dvh', objectFit: 'contain', alignSelf: 'center' }} />
            </Modal>
          )}
        </PhoneContext.Provider>
      </ZoomContext.Provider>
    </SecsContext.Provider>
  );
}

function Drawer({ side, title, onClose, children }: { side: 'left' | 'right'; title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="drawer-back" onClick={onClose}>
      <aside className={`drawer ${side}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <h3>{title}</h3>
          <button className="small" onClick={onClose}>
            Zavrieť
          </button>
        </div>
        <div className="drawer-body">{children}</div>
      </aside>
    </div>
  );
}

function IconPlayers() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="9" cy="7" r="3.2" />
      <path d="M2.5 19c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6v1h-13z" />
      <circle cx="17" cy="8" r="2.6" opacity=".75" />
      <path d="M16.2 13.1c3 .2 5.3 2.3 5.3 5.4v1.5h-4.3v-1c0-2.3-.4-4.2-1-5.9z" opacity=".75" />
    </svg>
  );
}

function IconChat() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm3 6.2a1.3 1.3 0 1 0 0 .1zm5 0a1.3 1.3 0 1 0 0 .1zm5 0a1.3 1.3 0 1 0 0 .1z" />
    </svg>
  );
}

/** Bottom edge of a phone chip: the party's direction colour(s); a centrist axis adds none. */
function comboEdge(c: Combo): string {
  const cols = [c.social, c.econ].filter((d) => d !== 'CE' && d !== 'US').map((d) => DIR_COLOR[d]);
  if (cols.length === 0) return 'var(--grey)';
  if (cols.length === 1) return cols[0]!;
  return `linear-gradient(90deg, ${cols[0]} 0 50%, ${cols[1]} 50% 100%)`;
}

/** Phone: one compact chip per player; tap opens the full list. */
function PlayerStrip({
  g,
  bots,
  acting,
  onOpen,
}: {
  g: PlayerView;
  bots: Record<string, BotLevel>;
  acting: Map<string, string>;
  onOpen: () => void;
}) {
  const campaign = g.phase === 'campaign' || g.phase === 'setup';
  return (
    <button className="pstrip" onClick={onOpen} aria-label="Zobraziť hráčov">
      {g.players.map((p) => {
        const color = playerColor(g.players, p.id);
        const count = campaign ? voters(g, p.id) : p.seats;
        return (
          <span
            key={p.id}
            className={`pchip${acting.has(p.id) ? ' acting' : ''}${p.id === g.me ? ' me' : ''}`}
            style={{ '--pc': color, '--edge': comboEdge(p.combo) } as React.CSSProperties}
            title={comboName(p.combo)}
          >
            <span className="pchip-top">
              <Figure color={color} size={18} />
              {count}
              {!campaign && (
                <span className="pchip-pts">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/ui/zeton_1.webp" width={12} height={12} alt="" />
                  {p.points}
                </span>
              )}
            </span>
            <span className="pchip-name">
              {p.id === g.me ? 'Ty' : p.name.split(' ')[0]}
              {bots[p.id] && <span className="pchip-bot">bot</span>}
            </span>
          </span>
        );
      })}
    </button>
  );
}

function YearTrack({ year }: { year: number }) {
  return (
    <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }} title={`Rok ${year} zo 4`}>
      {[1, 2, 3, 4].map((y) => (
        <span
          key={y}
          style={{
            width: 26,
            height: 26,
            borderRadius: 13,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 900,
            fontSize: 13,
            background: y === year ? '#fff' : 'transparent',
            color: y === year ? '#000' : '#fff',
            border: '2px solid #fff',
            opacity: y < year ? 0.4 : 1,
          }}
        >
          {y}
        </span>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Side columns
// ---------------------------------------------------------------------------

function Players({ g, bots, acting }: { g: PlayerView; bots: Record<string, BotLevel>; acting: Map<string, string> }) {
  const campaign = g.phase === 'campaign' || g.phase === 'setup';
  return (
    <div className={`panel players${g.players.length >= 5 ? " many" : ""}${campaign ? " camp" : ""}`}>
      {g.players.map((p) => {
        const color = playerColor(g.players, p.id);
        const label = acting.get(p.id);
        const count = campaign ? voters(g, p.id) : p.seats;
        return (
          <div key={p.id} className={`prow${label ? ' acting' : ''}`} style={{ '--pc': color } as React.CSSProperties}>
            <div className="prow-name">
              <Figure color={color} size={20} />
              <span title={p.name} style={{ fontWeight: p.id === g.me ? 900 : 700, opacity: p.eliminated ? 0.5 : 1 }}>
                {p.name}
              </span>
              {p.id === g.me && <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>(ty)</span>}
            </div>
            <div className="prow-stats">
              <span className="stat-big" title={campaign ? 'Voliči na plániku' : 'Poslanci'}>
                <Figure color={color} size={26} />
                {count}
              </span>
              <span className="stat-label">{campaign ? 'voliči' : 'poslanci'}</span>
              {!campaign && (
                <span className="stat-small" title="Politické body">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/ui/zeton_1.webp" width={16} height={16} alt="" />
                  {p.points} b.
                </span>
              )}
            </div>
            <div className="row" style={{ gap: 3 }}>
              {label && <span className="act-label">{label}</span>}
              {bots[p.id] && <BotBadge level={BOT_LEVEL_NAME[bots[p.id]!]} />}
              <ComboBadge combo={p.combo} p={p} />
              {p.premier && <span className="badge" style={{ background: 'var(--blue)', color: '#fff' }}>PREMIÉR</span>}
              {p.role && <span className="badge">{p.role === 'coalition' ? 'KOALÍCIA' : 'OPOZÍCIA'}</span>}
              {p.eliminated && <span className="badge" style={{ background: '#444', color: '#fff' }}>MIMO HRY</span>}
            </div>
            {g.phase === 'campaign' && (
              <div className="prow-info">
                <span>
                  ruka {p.handCount} · balíček {p.deckCount}
                  {(p.restrict.noPromise || p.restrict.onlyPromise || p.restrict.noDraw) && (
                    <span style={{ color: '#ffb4b4' }}>
                      {' · '}
                      {[p.restrict.noPromise && 'nesmie hrať sľub', p.restrict.onlyPromise && 'smie hrať iba sľub', p.restrict.noDraw && 'neťahá kartu']
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  )}
                </span>
                {p.promises.length > 0 && (
                  <span className="mini-cards" title="Vyložené sľuby">
                    {p.promises.map((id) => (
                      <CardView key={id} id={id} />
                    ))}
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function PlayTitle({ g, lp }: { g: PlayerView; lp: LastPlay }) {
  const p = byId(g, lp.player);
  const c = lp.cardId ? CARD_BY_ID[lp.cardId] : null;
  const who = <strong style={{ color: playerColor(g.players, p.id) }}>{p.id === g.me ? 'Ty' : p.name}</strong>;
  if (lp.kind === 'timeout') return <span>{who}: čas na ťah vypršal – karta odhodená</span>;
  if (lp.kind === 'discard' || !c)
    return (
      <span>
        {who} {p.id === g.me ? 'odhadzuješ' : 'odhadzuje'} kartu (žiadna sa nedala zahrať)
      </span>
    );
  return (
    <span>
      {who} {p.id === g.me ? 'hráš' : 'hrá'} {c.kind === 'promise' ? 'sľub' : 'aktivitu'} <strong>{c.name}</strong>
      {lp.repeated && CARD_BY_ID[lp.repeated] && (
        <>
          {' '}
          → opakuje <strong>{CARD_BY_ID[lp.repeated]!.name}</strong>
        </>
      )}
      {lp.target && (
        <>
          {' '}
          → cieľ: <strong style={{ color: playerColor(g.players, lp.target) }}>{byId(g, lp.target).name}</strong>
        </>
      )}
    </span>
  );
}

/** Result lines without the ones the title already says. */
const visibleResult = (lp: LastPlay) => lp.result.filter((r) => !r.includes(' opakuje aktivitu '));

type LogItem = { key: string; play?: LastPlay; msg?: string };

/** The game log, newest first, with campaign plays shown as a card and their results instead of plain lines. */
function mergeLog(log: LogEntry[], plays: LastPlay[], players: PublicPlayer[]): LogItem[] {
  const byAt = new Map<number, LastPlay[]>();
  for (const lp of plays) if (lp.at !== undefined) byAt.set(lp.at, [...(byAt.get(lp.at) ?? []), lp]);
  const used = new Set<number>();
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? '';
  const isTitle = (lp: LastPlay, msg: string) =>
    msg.startsWith(`${name(lp.player)} hrá `) || msg === `${name(lp.player)} odhadzuje kartu` || msg === `${name(lp.player)}: čas na ťah vypršal, karta odhodená` ||
    msg === `${name(lp.player)} nestihol ťah, karta odhodená`;
  const out: LogItem[] = [];
  for (let i = log.length - 1; i >= 0; i--) {
    const l = log[i]!;
    const same = byAt.get(l.at);
    if (same) {
      const lp = [...same].reverse().find((x) => !used.has(x.id) && isTitle(x, l.msg));
      if (lp) {
        used.add(lp.id);
        out.push({ key: `p${lp.id}`, play: lp });
        continue;
      }
      if (same.some((x) => x.result.includes(l.msg))) continue;
    }
    out.push({ key: `l${i}`, msg: l.msg });
  }
  return out;
}

function GameLog({ g }: { g: PlayerView }) {
  const plays = g.campaign?.plays;
  const items = useMemo(() => mergeLog(g.log, plays ?? [], g.players), [g.log, plays, g.players]);
  return (
    <div className="panel fill-panel game-log">
      <h3>Priebeh hry</h3>
      <div className="scroll col" style={{ gap: 0, flex: '1 1 0' }}>
        {!items.length && <span className="muted">Zatiaľ sa nič nestalo.</span>}
        {items.map((it, i) =>
          it.play ? (
            <div key={it.key} className={`play${i === 0 ? ' newest' : ''}`}>
              <CardView id={it.play.cardId} />
              <div className="col" style={{ gap: 2 }}>
                <PlayTitle g={g} lp={it.play} />
                {visibleResult(it.play).map((r, k) => (
                  <span key={k} className="result">
                    {tie(r)}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div key={it.key} className={`log-line${i === 0 ? ' newest' : ''}`}>
              {tie(it.msg!)}
            </div>
          ),
        )}
      </div>
    </div>
  );
}

interface VoteRow {
  p: PublicPlayer;
  /** null = did not vote in time (counts as no). */
  yes: boolean | null;
  pts: number;
  why: string;
}

/** Who voted how on the last promise, and what it brought each player. */
function voteRows(g: PlayerView, lv: VoteOutcome): VoteRow[] {
  return g.players
    .filter((p) => !p.eliminated)
    .map((p) => {
      const yes = lv.votes[p.id] ?? null;
      const pts = lv.points?.[p.id] ?? 0;
      let why = '';
      if (p.id === lv.owner) {
        const n = lv.ownStaff ?? 0;
        const value = CARD_BY_ID[lv.cardId]?.value ?? 1;
        why = !lv.passed ? 'sľub neprešiel' : n ? `hodnota ${value} × ${n} ${plural(n, 'poslanec', 'poslanci', 'poslancov')}` : 'na sľube bez vlastného poslanca';
      } else if (yes === null) why = 'bez hlasu, ráta sa ako nie';
      else if (yes && lv.passed) why = pts > 0 ? 'sľub je v súlade s cieľom' : pts < 0 ? 'sľub je proti cieľu' : 'sľub nie je v cieli';
      return { p, yes, pts, why };
    });
}

function Points({ pts }: { pts: number }) {
  return <strong className={pts > 0 ? 'pts-up' : pts < 0 ? 'pts-down' : 'pts-zero'}>{pts > 0 ? `+${pts} b.` : pts < 0 ? `−${-pts} b.` : '0 b.'}</strong>;
}

/** Seats for and against, with a mark at the majority. */
function VoteBar({ g, lv }: { g: PlayerView; lv: VoteOutcome }) {
  const total = g.players.reduce((a, p) => a + (p.eliminated ? 0 : p.seats), 0) || 1;
  const need = lv.need ?? Math.floor(total / 2) + 1;
  return (
    <div className="col" style={{ gap: 4 }}>
      <div className="vote-bar" role="img" aria-label={`Za ${lv.yesSeats}, proti ${total - lv.yesSeats}, treba ${need}`}>
        <span className="yes" style={{ width: `${(lv.yesSeats / total) * 100}%` }} />
        <span className="need" style={{ left: `${(need / total) * 100}%` }} />
      </div>
      <span className="muted" style={{ fontSize: 13 }}>
        {tie(`Za ${lv.yesSeats} · proti ${total - lv.yesSeats} · treba ${need}`)}
      </span>
    </div>
  );
}

/** Result of the vote that has just ended: shown to everybody for a few seconds before the game goes on. */
function VoteResultDialog({ g }: { g: PlayerView }) {
  const gov = g.gov!;
  const lv = gov.lastVote;
  if (!lv) return null;
  return (
    <Modal title={`Výsledok hlasovania ${gov.voteIdx + 1}/${gov.agenda.length}`} minimizable aside={<Timer small />} key={`result-${gov.year}-${lv.cardId}`}>
      <div className="vr-head">
        <CardView id={lv.cardId} zoom={false} />
        <div className="col" style={{ gap: 6, minWidth: 0 }}>
          <strong className={`vr-verdict ${lv.passed ? 'pts-up' : 'pts-down'}`}>{lv.passed ? 'SCHVÁLENÝ' : 'NESCHVÁLENÝ'}</strong>
          <h3 style={{ margin: 0 }}>{CARD_BY_ID[lv.cardId]?.name}</h3>
          <VoteBar g={g} lv={lv} />
        </div>
      </div>
      <div className="vr-rows">
        {voteRows(g, lv).map(({ p, yes, pts, why }) => (
          <div key={p.id} className="vr-row" style={{ '--pc': playerColor(g.players, p.id) } as React.CSSProperties}>
            {yes === null ? (
              <span className="vr-card none">?</span>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img className={`vr-card ${yes ? 'yes' : 'no'}`} src={yes ? '/ui/ano.webp' : '/ui/nie.webp'} width={283} height={400} alt={yes ? 'Áno' : 'Nie'} />
            )}
            <div className="vr-who">
              <PlayerChip p={p} players={g.players} me={g.me} />
              <span className="muted">
                {p.id === lv.owner && <span className="badge">MAJITEĽ</span>} {tie(`${p.seats} ${plural(p.seats, 'poslanec', 'poslanci', 'poslancov')}`)}
              </span>
            </div>
            <div className="vr-pts">
              <Points pts={pts} />
              {why && <span className="muted">{tie(why)}</span>}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}

function LastVote({ g }: { g: PlayerView }) {
  const lv = g.gov?.lastVote;
  // While the result dialog is up, the panel would only repeat it.
  if (!lv || g.gov!.step === 'result') return null;
  return (
    <div className="panel plays">
      <h3>Posledné hlasovanie</h3>
      <div className="scroll">
        <div className="play newest">
          <CardView id={lv.cardId} />
          <span>
            <strong>{CARD_BY_ID[lv.cardId]?.name}</strong>
            <br />
            <strong className={lv.passed ? 'pts-up' : 'pts-down'}>{lv.passed ? 'SCHVÁLENÝ' : 'NESCHVÁLENÝ'}</strong>{' '}
            <span className="muted">{tie(`(${lv.yesSeats} za)`)}</span>
          </span>
        </div>
        {voteRows(g, lv).map(({ p, yes, pts }) => (
          <div key={p.id} className="lv-row">
            <PlayerChip p={p} players={g.players} me={g.me} />
            <span className={`lv-vote ${yes ? 'yes' : 'no'}`}>{yes === null ? '–' : yes ? 'ÁNO' : 'NIE'}</span>
            <Points pts={pts} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Plays by other players that this client has not shown yet, one after another. */
function usePlayQueue(plays: LastPlay[] | undefined, me: string | null) {
  const seen = useRef<number | null>(null);
  const [queue, setQueue] = useState<LastPlay[]>([]);
  useEffect(() => {
    const list = plays ?? [];
    const maxId = list.at(-1)?.id ?? 0;
    if (seen.current === null) {
      seen.current = maxId;
      return;
    }
    const fresh = list.filter((p) => p.id > seen.current! && p.player !== me);
    seen.current = Math.max(seen.current, maxId);
    if (fresh.length) setQueue((q) => [...q, ...fresh]);
  }, [plays, me]);
  const current = queue[0] ?? null;
  const backlog = useRef(0);
  backlog.current = queue.length;
  useEffect(() => {
    if (!current) return;
    const activity = current.cardId && CARD_BY_ID[current.cardId]?.kind === 'activity';
    const ms = backlog.current > 1 ? 1600 : activity ? 3200 : 2300;
    const t = setTimeout(() => setQueue((q) => q.slice(1)), ms);
    return () => clearTimeout(t);
  }, [current]);
  return { current, skip: () => setQueue((q) => q.slice(1)) };
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

function Setup({ g, me, act }: { g: PlayerView; me: PublicPlayer | null; act: Act }) {
  const choosing = me && me.extraOptions.length > 0 && !me.extra;
  return (
    <div className="panel center-panel">
      <h3>Príprava</h3>
      <span className="muted">Hráte v troch, každý si vyberá tretiu orientáciu a dostane aj jej balíček kariet.</span>
      {g.players.map((p) => (
        <span key={p.id}>
          <PlayerChip p={p} players={g.players} me={g.me} /> {p.extra ? `· ${ORIENTATIONS[p.extra].name}` : '· vyberá…'}
        </span>
      ))}
      {choosing && (
        <Modal title="Vyber si tretiu orientáciu" minimizable aside={<Timer small />}>
          <div className="row" style={{ alignItems: 'flex-start' }}>
            {me.extraOptions.map((o) => (
              <div key={o} className="col" style={{ alignItems: 'center' }}>
                <CardView src={`/cards/${o}/0.webp`} width={170} onClick={() => act({ type: 'chooseExtra', orientation: o })} />
                <button onClick={() => act({ type: 'chooseExtra', orientation: o })}>{ORIENTATIONS[o].name}</button>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Board (image + figure overlay)
// ---------------------------------------------------------------------------

const GRID_START = 295 / 2500;
const GRID_STEP = 389 / 2500;
const GRID_CELL = 354 / 2500;

function Board({
  g,
  pickable,
  selected,
  onCell,
  mySpectrum,
  flash,
}: {
  g: PlayerView;
  pickable?: Set<number>;
  selected?: number[];
  onCell?: (i: number) => void;
  mySpectrum?: Set<number>;
  flash?: { cells: number[]; color: string } | null;
}) {
  return (
    <div className="board">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/board/front.webp" alt="Hrací plánik" draggable={false} />
      {g.board.map((owner, i) => {
        const r = Math.floor(i / 5);
        const c = i % 5;
        const pick = !!onCell && !!pickable?.has(i);
        const cls = [
          'cell',
          pick ? 'pick' : '',
          selected?.includes(i) ? 'sel' : '',
          !pick && mySpectrum && !mySpectrum.has(i) ? 'dim' : '',
          flash?.cells.includes(i) ? 'flash' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <div
            key={i}
            className={cls}
            onClick={pick ? () => onCell!(i) : undefined}
            style={
              {
                left: `${(GRID_START + c * GRID_STEP) * 100}%`,
                top: `${(GRID_START + r * GRID_STEP) * 100}%`,
                width: `${GRID_CELL * 100}%`,
                height: `${GRID_CELL * 100}%`,
                '--fc': flash?.color,
              } as React.CSSProperties
            }
          >
            {owner && <Figure color={playerColor(g.players, owner)} size="72%" title={byId(g, owner).name} />}
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Campaign
// ---------------------------------------------------------------------------

const CELL_OPS: EffectOp[] = ['gainVoters', 'convince', 'removeVoter'];

function cellPool(g: PlayerView, me: PublicPlayer, e: Effect): number[] {
  const spec = spectrum(me.combo);
  if (e.op === 'gainVoters') return spec.filter((c) => g.board[c] === null);
  if (e.op === 'convince') return spec.filter((c) => g.board[c] !== null && g.board[c] !== me.id);
  if (e.op === 'removeVoter') return g.board.flatMap((o, i) => (o ? [i] : []));
  return [];
}
function cellNeed(g: PlayerView, me: PublicPlayer, e: Effect): number {
  const pool = cellPool(g, me, e).length;
  const left = 15 - g.board.filter(Boolean).length;
  if (e.op === 'gainVoters') return Math.min(e.n, pool, me.supply, left);
  if (e.op === 'convince') return Math.min(e.n, pool, me.supply);
  if (e.op === 'removeVoter') return Math.min(1, pool);
  return 0;
}
function targetOptions(g: PlayerView, me: PublicPlayer, op: EffectOp): PublicPlayer[] {
  const rule = TARGET_RULE[op];
  if (op === 'repeatLast')
    return g.players.filter(
      (p) =>
        p.lastActivity &&
        !CARD_BY_ID[p.lastActivity]!.effects.some((e) => e.op === 'repeatLast') &&
        CARD_BY_ID[p.lastActivity]!.effects.some((e) => effectUseful(g, me, e)),
    );
  if (!rule) return [];
  const mine = voters(g, me.id);
  return g.players.filter((p) => !p.eliminated && (rule === 'any' || p.id !== me.id) && (rule !== 'richer' || voters(g, p.id) > mine));
}
/** Client-side mirror of the engine rule (the server has the final word). */
function effectUseful(g: PlayerView, me: PublicPlayer, e: Effect): boolean {
  switch (e.op) {
    case 'gainVoters':
    case 'convince':
    case 'removeVoter':
      return cellNeed(g, me, e) > 0;
    case 'takeFromDiscard':
      return (me.discard ?? []).length > 0;
    case 'draw':
    case 'peekReorder':
    case 'tutor':
      return me.deckCount > 0;
    case 'discardFromHand':
      return g.players.some((x) => !x.eliminated && x.handCount > 0);
    case 'forceRemove':
    case 'repeatLast':
      return targetOptions(g, me, e.op).length > 0;
    default:
      return true;
  }
}
function playable(g: PlayerView, me: PublicPlayer, id: string): boolean {
  const c = CARD_BY_ID[id];
  if (!c) return false;
  if (c.kind === 'promise') return !me.restrict.noPromise;
  if (me.restrict.onlyPromise) return false;
  return c.effects.some((e) => effectUseful(g, me, e));
}

/** Inputs a card needs: one effect per card in this game. */
function inputKind(c: CardDef): 'cells' | 'target' | 'pick' | 'repeat' | 'none' {
  const e = c.effects[0];
  if (!e) return 'none';
  if (CELL_OPS.includes(e.op)) return 'cells';
  if (e.op === 'takeFromDiscard') return 'pick';
  if (e.op === 'repeatLast') return 'repeat';
  if (TARGET_RULE[e.op]) return 'target';
  return 'none';
}

function Campaign({
  g,
  me,
  act,
  spot,
  skipSpot,
}: {
  g: PlayerView;
  me: PublicPlayer | null;
  act: Act;
  spot: LastPlay | null;
  skipSpot: () => void;
}) {
  const cs = g.campaign!;
  const current = g.players[cs.current]!;
  const pend = cs.pending;
  const myPending = pend && me && pend.player === me.id ? pend : null;
  const myTurn = !!me && me.id === current.id && !pend;

  const [cardId, setCardId] = useState<string | null>(null);
  const [prm, setPrm] = useState<PlayParams>({});
  const [busy, setBusy] = useState(false);
  const turnKey = `${cs.current}:${cs.plays?.at(-1)?.id ?? 0}:${pend?.type ?? ''}`;
  useEffect(() => {
    setCardId(null);
    setPrm({});
  }, [turnKey]);
  const run = async (a: Action) => {
    if (busy) return;
    setBusy(true);
    try {
      await act(a);
    } finally {
      setBusy(false);
    }
  };
  const cancel = () => {
    setCardId(null);
    setPrm({});
  };

  const mySpec = useMemo(() => (me ? new Set(spectrum(me.combo)) : undefined), [me]);
  const card = cardId ? CARD_BY_ID[cardId]! : null;
  const kind = card ? inputKind(card) : 'none';
  const anyPlayable = me ? (me.hand ?? []).some((id) => playable(g, me, id)) : false;
  const canPlayCard = !!card && !!me && playable(g, me, card.id);
  // Card whose inputs we collect (the repeated card for "repeat").
  const repeatFrom = kind === 'repeat' && prm.target ? byId(g, prm.target) : null;
  const inputCard = kind === 'repeat' ? (repeatFrom?.lastActivity ? CARD_BY_ID[repeatFrom.lastActivity]! : null) : card;
  const inputs: PlayParams = kind === 'repeat' ? (prm.sub ?? {}) : prm;
  const withInputs = (x: PlayParams): PlayParams => (kind === 'repeat' ? { ...prm, sub: { ...(prm.sub ?? {}), ...x } } : { ...prm, ...x });
  const effect = inputCard?.effects[0];
  const need = me && effect && inputCard && inputKind(inputCard) === 'cells' ? cellNeed(g, me, effect) : 0;
  const cellsMode = myTurn && canPlayCard && need > 0;
  const play = (x: PlayParams = {}) => card && run({ type: 'play', cardId: card.id, ...withInputs(x) });

  // Board interaction
  let pickable: Set<number> | undefined;
  let onCell: ((i: number) => void) | undefined;
  let selected: number[] | undefined;
  if (myPending?.type === 'autoVoter' && me) {
    pickable = new Set(spectrum(me.combo).filter((c) => g.board[c] === null));
    onCell = (i) => void run({ type: 'autoVoter', cell: i });
  } else if (myPending?.type === 'removeOwn' && me) {
    pickable = new Set(g.board.flatMap((o, i) => (o === me.id ? [i] : [])));
    selected = prm.cells;
    onCell = (i) => {
      const next = toggle(prm.cells ?? [], i);
      if (next.length >= myPending.count) void run({ type: 'removeOwn', cells: next.slice(-myPending.count) });
      else setPrm({ cells: next });
    };
  } else if (cellsMode && me && effect) {
    pickable = new Set(cellPool(g, me, effect));
    selected = inputs.cells;
    onCell = (i) => {
      if (busy) return;
      const next = toggle(inputs.cells ?? [], i);
      if (next.length >= need) void play({ cells: next.slice(-need) });
      else setPrm(withInputs({ cells: next }));
    };
  }

  const spotColor = spot ? playerColor(g.players, spot.player) : '';
  const phone = useContext(PhoneContext);
  const board = (
    <Board
      g={g}
      pickable={pickable}
      selected={selected}
      onCell={onCell}
      mySpectrum={mySpec}
      flash={spot ? { cells: spot.cells, color: spotColor } : null}
    />
  );

  return (
    <>
      <div className="board-wrap">
        {!phone && (
          <div className="stage">
            {spot ? (
              <Spotlight g={g} lp={spot} onClick={skipSpot} />
            ) : cellsMode && card ? (
              <div className="spot-inner">
                <CardView id={card.id} fill />
                <div className="spot-text">
                  <span>
                    Hráš <strong>{card.name}</strong>
                  </span>
                </div>
              </div>
            ) : (
              <div className="stage-empty">Tu sa ukáže karta, ktorú zahrá súper.</div>
            )}
          </div>
        )}
        {board}
      </div>

      <div className="hand-row">
        {phone && (
          <div className="panel action-box">
            <ActionPrompt
              g={g}
              me={me}
              myTurn={myTurn}
              myPending={myPending}
              card={cellsMode ? card : null}
              inputCard={kind === 'repeat' ? inputCard : null}
              need={need}
              chosen={(myPending?.type === 'removeOwn' ? prm.cells : inputs.cells)?.length ?? 0}
              anyPlayable={anyPlayable}
              onCancel={cancel}
            />
          </div>
        )}
        <div className="hand">
          {(me?.hand ?? []).map((id) => (
            <CardView
              key={id}
              id={id}
              fill
              selected={id === cardId}
              dim={myTurn && anyPlayable && !playable(g, me!, id)}
              onClick={myTurn && !busy ? () => (setCardId(id), setPrm({})) : undefined}
            />
          ))}
          {!me && <span className="muted">Sleduješ hru ako divák.</span>}
        </div>
        {!phone && (
          <div className="panel action-box">
            <ActionPrompt
              g={g}
              me={me}
              myTurn={myTurn}
              myPending={myPending}
              card={cellsMode ? card : null}
              inputCard={kind === 'repeat' ? inputCard : null}
              need={need}
              chosen={(myPending?.type === 'removeOwn' ? prm.cells : inputs.cells)?.length ?? 0}
              anyPlayable={anyPlayable}
              onCancel={cancel}
            />
          </div>
        )}
        {phone && spot && <Spotlight g={g} lp={spot} onClick={skipSpot} banner />}
      </div>

      {myTurn && card && me && !cellsMode && (
        <CardDialog
          key={card.id}
          g={g}
          me={me}
          card={card}
          prm={prm}
          setPrm={setPrm}
          run={run}
          busy={busy}
          canPlay={canPlayCard}
          canDiscard={!anyPlayable}
          onCancel={cancel}
        />
      )}
      {myPending && myPending.type === 'reorder' && <ReorderDialog cards={myPending.cards} run={run} />}
      {myPending && myPending.type === 'tutor' && me && (
        <Modal title="Vyber si kartu z balíčka" minimizable aside={<Timer small />}>
          <span className="muted">Kliknutím si kartu vezmeš do ruky.</span>
          <div className="pick-list">
            {(me.deck ?? []).map((id) => (
              <CardView key={id} id={id} width={110} onClick={() => void run({ type: 'pickFromDeck', cardId: id })} />
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}

function Spotlight({ g, lp, onClick, banner }: { g: PlayerView; lp: LastPlay; onClick: () => void; banner?: boolean }) {
  const c = lp.cardId ? CARD_BY_ID[lp.cardId] : null;
  return (
    <div
      className={banner ? 'spot-banner' : 'spot-inner'}
      key={lp.id}
      onClick={onClick}
      title="Kliknutím zavrieš"
      style={{ '--pc': playerColor(g.players, lp.player) } as React.CSSProperties}
    >
      <CardView id={lp.cardId} fill zoom={false} />
      <div className="spot-text">
        <PlayTitle g={g} lp={lp} />
        {c && c.kind === 'activity' && <span className="muted" style={{ fontSize: '0.85em' }}>{tie(c.text)}</span>}
        {visibleResult(lp).map((r, k) => (
          <span key={k} style={{ fontSize: '0.9em' }}>
            • {tie(r)}
          </span>
        ))}
      </div>
    </div>
  );
}

function ActionPrompt({
  g,
  me,
  myTurn,
  myPending,
  card,
  inputCard,
  need,
  chosen,
  anyPlayable,
  onCancel,
}: {
  g: PlayerView;
  me: PublicPlayer | null;
  myTurn: boolean;
  myPending: NonNullable<PlayerView['campaign']>['pending'];
  card: CardDef | null;
  inputCard: CardDef | null;
  need: number;
  chosen: number;
  anyPlayable: boolean;
  onCancel: () => void;
}) {
  const cs = g.campaign!;
  const phone = useContext(PhoneContext);
  if (myPending?.type === 'autoVoter')
    return (
      <>
        <strong className="big">Získaj voliča</strong>
        <span>Všetky sľuby sú zahraté. Klikni na voľné políčko vo svojom spektre.</span>
      </>
    );
  if (myPending?.type === 'removeOwn')
    return (
      <>
        <strong className="big">Odstráň svojich voličov</strong>
        <span>
          {tie(
            `Klikni na plániku na ${myPending.count} ${plural(myPending.count, 'svojho voliča', 'svojich voličov', 'svojich voličov')} (${chosen}/${myPending.count}).`,
          )}
        </span>
      </>
    );
  if (myPending) return <span>Vyber v okne…</span>;
  if (card) {
    const e = (inputCard ?? card).effects[0]!;
    return (
      <>
        <strong className="big">{card.name}</strong>
        {inputCard && <span className="muted">Opakuješ: {inputCard.name}</span>}
        <span>
          {tie(
            (e.op === 'removeVoter' ? 'Klikni na voliča, ktorého odstrániš.' : `Klikni na plániku na ${need} ${plural(need, 'políčko', 'políčka', 'políčok')}.`) +
              (need > 1 ? ` (${chosen}/${need})` : ''),
          )}
        </span>
        <button className="small" onClick={onCancel} style={{ alignSelf: 'flex-start' }}>
          Zrušiť
        </button>
      </>
    );
  }
  if (myTurn && me)
    return (
      <>
        <strong className="big">Si na ťahu</strong>
        <span>{anyPlayable ? 'Klikni na kartu, ktorú chceš zahrať.' : 'Nemáš kartu, ktorú môžeš zahrať. Klikni na kartu a odhoď ju.'}</span>
        {me.restrict.noPromise && <span style={{ color: '#ffb4b4' }}>Tento ťah nesmieš hrať sľub.</span>}
        {me.restrict.onlyPromise && <span style={{ color: '#ffb4b4' }}>Tento ťah smieš hrať iba sľub.</span>}
        {me.restrict.noDraw && <span style={{ color: '#ffb4b4' }}>Po ťahu si nepotiahneš kartu.</span>}
        <DeckInfo me={me} />
      </>
    );
  const cur = g.players[cs.current]!;
  return (
    <>
      <span className="muted">
        Na ťahu: <strong style={{ color: playerColor(g.players, cur.id) }}>{cur.name}</strong>. Zahrané karty sa ukážu{' '}
        {phone ? 'na mieste tvojich kariet' : 'vedľa plánika'} a v priebehu hry.
      </span>
      {me && <DeckInfo me={me} />}
    </>
  );
}

/** Cards left to draw; one is drawn at the end of every turn while any are left. */
function DeckInfo({ me }: { me: PublicPlayer }) {
  return me.deckCount > 0 ? (
    <span className="muted" style={{ fontSize: 12 }}>
      <span className="nowrap">
        V balíčku {me.deckCount} {plural(me.deckCount, 'karta', 'karty', 'kariet')}
      </span>
      {!me.restrict.noDraw && (
        <>
          {' · '}
          <span className="nowrap">na konci ťahu ťaháš 1</span>
        </>
      )}
    </span>
  ) : (
    <span style={{ fontSize: 12, color: '#ffb4b4' }}>Balíček je prázdny, už neťaháš.</span>
  );
}

function PlayerPick({
  g,
  options,
  onPick,
  extra,
  disabled,
}: {
  g: PlayerView;
  options: PublicPlayer[];
  onPick: (id: string) => void;
  extra?: (p: PublicPlayer) => React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <div className="pick-list">
      {options.map((p) => (
        <button key={p.id} className="pick-player" disabled={disabled} onClick={() => onPick(p.id)}>
          <Figure color={playerColor(g.players, p.id)} size={22} />
          <span className="col" style={{ gap: 0, alignItems: 'flex-start' }}>
            <span>
              {p.name}
              {p.id === g.me ? ' (ty)' : ''}
            </span>
            <span style={{ fontSize: 11, fontWeight: 400 }}>
              voliči {voters(g, p.id)} · ruka {p.handCount}
              {extra ? <> · {extra(p)}</> : null}
            </span>
          </span>
        </button>
      ))}
      {!options.length && <span className="muted">Nie je koho vybrať.</span>}
    </div>
  );
}

/** One dialog for every card that needs a choice other than board cells. */
function CardDialog({
  g,
  me,
  card,
  prm,
  setPrm,
  run,
  busy,
  canPlay,
  canDiscard,
  onCancel,
}: {
  g: PlayerView;
  me: PublicPlayer;
  card: CardDef;
  prm: PlayParams;
  setPrm: (p: PlayParams) => void;
  run: (a: Action) => Promise<void>;
  busy: boolean;
  canPlay: boolean;
  canDiscard: boolean;
  onCancel: () => void;
}) {
  const kind = inputKind(card);
  const send = (p: PlayParams) => void run({ type: 'play', cardId: card.id, ...p });
  const repeatFrom = kind === 'repeat' && prm.target ? byId(g, prm.target) : null;
  const sub = repeatFrom?.lastActivity ? CARD_BY_ID[repeatFrom.lastActivity]! : null;

  const choose = (c: CardDef, done: (p: PlayParams) => void) => {
    const k = inputKind(c);
    const e = c.effects[0];
    if (k === 'target' && e)
      return (
        <>
          <span>{e.op === 'forceRemove' ? 'Vyber hráča, ktorý musí odstrániť voličov:' : 'Vyber hráča:'}</span>
          <PlayerPick g={g} options={targetOptions(g, me, e.op)} onPick={(t) => done({ target: t })} disabled={busy} />
        </>
      );
    if (k === 'pick')
      return (
        <>
          <span>Vyber kartu z odhadzovacieho balíčka:</span>
          <div className="pick-list">
            {(me.discard ?? []).map((id) => (
              <CardView key={id} id={id} width={92} onClick={() => done({ pick: id })} />
            ))}
          </div>
        </>
      );
    return (
      <button className="primary" style={{ alignSelf: 'flex-start' }} disabled={busy} onClick={() => done({})}>
        Zahrať kartu
      </button>
    );
  };

  let body: React.ReactNode;
  if (!canPlay) body = <span style={{ color: '#ffb4b4' }}>Túto kartu teraz nemôžeš zahrať.</span>;
  else if (kind === 'repeat' && !sub)
    body = (
      <>
        <span>Koho poslednú aktivitu zopakuješ?</span>
        <PlayerPick
          g={g}
          options={targetOptions(g, me, 'repeatLast')}
          disabled={busy}
          extra={(p) => <strong>{p.lastActivity ? CARD_BY_ID[p.lastActivity]!.name : ''}</strong>}
          onPick={(t) => {
            const c = CARD_BY_ID[byId(g, t).lastActivity!]!;
            const k = inputKind(c);
            const cells = k === 'cells' ? cellNeed(g, me, c.effects[0]!) : 0;
            if (k === 'none' || (k === 'cells' && cells === 0)) send({ target: t, sub: {} });
            else setPrm({ target: t, sub: {} });
          }}
        />
      </>
    );
  else if (kind === 'repeat' && sub)
    body = (
      <>
        <span>
          Opakuješ <strong>{sub.name}</strong>: <span className="muted">{sub.text}</span>
        </span>
        {choose(sub, (p) => send({ target: prm.target, sub: p }))}
      </>
    );
  else body = choose(card, (p) => send(p));

  return (
    <Modal
      title={card.kind === 'promise' ? 'Zahrať sľub' : 'Zahrať aktivitu'}
      onClose={onCancel}
      aside={<Timer small />}
      footer={
        <>
          {canDiscard && (
            <button className="danger" disabled={busy} onClick={() => void run({ type: 'discard', cardId: card.id })}>
              Odhodiť kartu
            </button>
          )}
          <button onClick={onCancel}>Zrušiť</button>
        </>
      }
    >
      <div className="card-dialog">
        <CardView id={card.id} zoom={false} />
        <div className="col">
          <h3 style={{ margin: 0 }}>{card.name}</h3>
          <span className="muted">{card.text}</span>
          {body}
        </div>
      </div>
    </Modal>
  );
}

function sameCards(a: string[], b: string[]) {
  return a.length === b.length && b.every((id) => a.includes(id));
}

function ReorderDialog({ cards, run }: { cards: string[]; run: (a: Action) => Promise<void> }) {
  const [order, setOrder] = useState(cards);
  // Every poll brings a new array; keep the player's order unless the cards themselves changed.
  useEffect(() => setOrder((o) => (sameCards(o, cards) ? o : cards)), [cards]);
  const move = (i: number, d: number) =>
    setOrder((o) => {
      const a = o.slice();
      const j = i + d;
      if (j < 0 || j >= a.length) return a;
      [a[i], a[j]] = [a[j]!, a[i]!];
      return a;
    });
  return (
    <Modal
      title="Zoraď vrchné karty balíčka"
      minimizable
      aside={<Timer small />}
      footer={
        <button className="primary" onClick={() => void run({ type: 'reorder', order })}>
          Potvrdiť poradie
        </button>
      }
    >
      <span className="muted">Vľavo = navrchu balíčka.</span>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        {order.map((id, i) => (
          <div key={id} className="col" style={{ alignItems: 'center' }}>
            <CardView id={id} width={120} />
            <div className="row" style={{ gap: 4 }}>
              <button className="small" onClick={() => move(i, -1)}>
                ←
              </button>
              <button className="small" onClick={() => move(i, 1)}>
                →
              </button>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Coalition
// ---------------------------------------------------------------------------

function Coalition({ g, me, act }: { g: PlayerView; me: PublicPlayer | null; act: Act }) {
  const cs = g.coalition!;
  const proposer = byId(g, cs.order[cs.idx]!);
  const need = Math.floor(g.players.reduce((a, p) => a + p.seats, 0) / 2) + 1;
  const pr = cs.proposal;
  const myVote = me && pr && pr.members.includes(me.id) && !(me.id in pr.votes);

  return (
    <div className="panel center-panel">
      <h3>Výsledky volieb · väčšina: {need} poslancov</h3>
      {cs.order.map((id, i) => {
        const p = byId(g, id);
        return (
          <div key={id} className="seats-row">
            <span>{i + 1}.</span>
            <PlayerChip p={p} players={g.players} me={g.me} />
            <span className="row" style={{ gap: 0 }}>
              {Array.from({ length: p.seats }, (_, k) => (
                <Figure key={k} color={playerColor(g.players, p.id)} size={28} />
              ))}
            </span>
            <strong>{p.seats}</strong>
          </div>
        );
      })}
      <span className="muted">
        Kolo návrhov {Math.min(cs.round, 2)} / 2 · navrhuje: <strong style={{ color: '#fff' }}>{proposer.name}</strong>. Ak sa nedohodnete,
        koalíciu vytvoria najsilnejšie strany.
      </span>
      {pr && (
        <div className="panel col" style={{ background: '#000' }}>
          <span style={{ fontSize: 17 }}>
            <strong>{byId(g, pr.by).name}</strong> navrhuje koalíciu <strong>{pr.members.map((m) => byId(g, m).name).join(' + ')}</strong> ·
            premiér <strong>{byId(g, pr.premier).name}</strong>
          </span>
          <ProposalVotes g={g} />
        </div>
      )}

      {!pr && me && proposer.id === me.id && <ProposeDialog g={g} me={me} need={need} act={act} key={`${cs.round}:${cs.idx}`} />}
      {pr && myVote && (
        <Modal title="Návrh koalície" minimizable aside={<Timer small />}>
          <span style={{ fontSize: 17 }}>
            <strong>{byId(g, pr.by).name}</strong> navrhuje koalíciu <strong>{pr.members.map((m) => byId(g, m).name).join(' + ')}</strong>
            {' · '}premiér <strong>{byId(g, pr.premier).name}</strong> (
            {pr.members.reduce((a, m) => a + byId(g, m).seats, 0)} poslancov).
          </span>
          <ProposalVotes g={g} />
          <span>Súhlasíš?</span>
          <div className="vote-cards">
            <VoteCard yes onClick={() => act({ type: 'voteProposal', accept: true })} />
            <VoteCard yes={false} onClick={() => act({ type: 'voteProposal', accept: false })} />
          </div>
        </Modal>
      )}
    </div>
  );
}

function ProposalVotes({ g }: { g: PlayerView }) {
  const pr = g.coalition!.proposal!;
  return (
    <div className="row">
      {pr.members.map((m) => (
        <span key={m} className="badge" style={{ background: m in pr.votes ? (pr.votes[m] ? '#2e8b3a' : 'var(--red)') : '#444', color: '#fff' }}>
          {byId(g, m).name}: {m in pr.votes ? (pr.votes[m] ? 'ÁNO' : 'NIE') : '…'}
        </span>
      ))}
    </div>
  );
}

function ProposeDialog({ g, me, need, act }: { g: PlayerView; me: PublicPlayer; need: number; act: Act }) {
  const cs = g.coalition!;
  const [members, setMembers] = useState<string[]>([me.id]);
  const [premier, setPremier] = useState<string>(me.id);
  const seats = members.reduce((a, m) => a + (g.players.find((p) => p.id === m)?.seats ?? 0), 0);
  return (
    <Modal
      title="Navrhni koalíciu a premiéra"
      minimizable
      aside={<Timer small />}
      footer={
        <>
          <button onClick={() => act({ type: 'skipProposal' })}>Preskočiť</button>
          <button className="primary" disabled={seats < need || !members.includes(premier)} onClick={() => act({ type: 'propose', members, premier })}>
            Navrhnúť ({seats}/{need} poslancov)
          </button>
        </>
      }
    >
      <span className="muted">Zaškrtni strany v koalícii (spolu aspoň {need} poslancov) a vyber premiéra.</span>
      {cs.order.map((id) => {
        const p = byId(g, id);
        if (p.eliminated) return null;
        return (
          <div key={id} className="row" style={{ justifyContent: 'space-between' }}>
            <label className="row" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={members.includes(id)}
                disabled={id === me.id}
                onChange={(e) => setMembers((cur) => (e.target.checked ? [...cur, id] : cur.filter((x) => x !== id)))}
              />
              <PlayerChip p={p} players={g.players} me={g.me} />
              <span className="muted">{p.seats} poslancov</span>
            </label>
            <label className="row muted" style={{ cursor: 'pointer' }}>
              <input type="radio" name="premier" checked={premier === id} disabled={!members.includes(id)} onChange={() => setPremier(id)} />
              premiér
            </label>
          </div>
        );
      })}
    </Modal>
  );
}

function VoteCard({ yes, onClick }: { yes: boolean; onClick: () => void }) {
  return (
    <button className="vote-card selectable" onClick={onClick} aria-label={yes ? 'Áno' : 'Nie'}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={yes ? '/ui/ano.webp' : '/ui/nie.webp'} width={283} height={400} alt="" />
    </button>
  );
}

// ---------------------------------------------------------------------------
// Government
// ---------------------------------------------------------------------------

/** Promise value badge takes the colour of the promise's direction (red, green, blue, yellow, grey). */
const valueColor = (cardId: string) => {
  const deck = CARD_BY_ID[cardId]?.deck;
  return deck ? DIR_COLOR[ORIENTATIONS[deck].dir] : '#fff';
};
const lightDir = (cardId: string) => {
  const deck = CARD_BY_ID[cardId]?.deck;
  const dir = deck ? ORIENTATIONS[deck].dir : null;
  return dir === 'P' || dir === 'CE' || dir === 'US';
};

function Government({ g, me, act, acting }: { g: PlayerView; me: PublicPlayer | null; act: Act; acting: Map<string, string> }) {
  const gov = g.gov!;
  const promises = Object.values(gov.promises);
  const placedCount = (pid: string) =>
    promises.reduce((a, pr) => a + (pr.staff[pid] ?? 0), 0) + (gov.opp[pid]?.count ?? 0) + gov.requests.filter((r) => r.from === pid).length;
  const myIdle = me ? me.seats - placedCount(me.id) : 0;
  const committees = gov.step === 'committees';
  const myRequests = me && committees ? gov.requests.filter((r) => gov.promises[r.cardId]?.owner === me.id) : [];
  const rejected = (cardId: string) => !!me && (gov.rejected ?? []).some((r) => r.from === me.id && r.cardId === cardId);

  const phone = useContext(PhoneContext);
  // Promises hit by this year's critics (highlighted until the next committees).
  const hits = gov.briefing && gov.briefing.year === gov.year && !committees ? gov.briefing.removals : [];

  return (
    <>
      {gov.step === 'briefing' ? (
        <BriefingStage g={g} />
      ) : (
        <div className="panel strip">
          <GovStrip g={g} me={me} act={act} myIdle={myIdle} />
        </div>
      )}

      <div className={`gov-rows${committees ? '' : ' compact'}`}>
        {g.players
          .filter((p) => !p.eliminated)
          .map((owner) => {
            const list = promises.filter((pr) => pr.owner === owner.id);
            const opp = gov.opp[owner.id];
            const showOppControls = committees && me?.id === owner.id && me.role === 'opposition';
            return (
              <div
                key={owner.id}
                className={`panel gov-row${acting.has(owner.id) ? ' acting' : ''}`}
                style={{ '--pc': playerColor(g.players, owner.id) } as React.CSSProperties}
              >
                <div className="gov-owner">
                  <PlayerChip p={owner} players={g.players} me={g.me} />
                  <span className="row" style={{ gap: 3 }}>
                    {owner.premier && <span className="badge" style={{ background: 'var(--blue)', color: '#fff' }}>PREMIÉR</span>}
                    {owner.role && <span className="badge">{owner.role === 'coalition' ? 'KOALÍCIA' : 'OPOZÍCIA'}</span>}
                  </span>
                  <span className="muted">
                    {owner.seats} poslancov
                    {phone && ` · ${owner.points} b.`}
                  </span>
                </div>
                <div className="gov-cards">
                  {list.map((pr) => {
                    const total = Object.values(pr.staff).reduce((a, b) => a + b, 0);
                    const pending = gov.requests.filter((r) => r.cardId === pr.cardId);
                    const mine = me ? (pr.staff[me.id] ?? 0) : 0;
                    const myPending = me ? pending.some((r) => r.from === me.id) : false;
                    const value = CARD_BY_ID[pr.cardId]?.value ?? 1;
                    const refused = rejected(pr.cardId);
                    const hit = hits.filter((h) => h.cardId === pr.cardId);
                    return (
                      <div key={pr.cardId} className={`gov-slot${hit.length ? ' hit' : ''}`}>
                        <div className="slot-card">
                          <span
                            className="value-badge"
                            title={`Hodnota sľubu: ${value} (toľko poslancov treba na hlasovanie)`}
                            style={{ '--vc': valueColor(pr.cardId) } as React.CSSProperties}
                            data-light={lightDir(pr.cardId) ? '' : undefined}
                          >
                            {value}
                          </span>
                          <CardView id={pr.cardId} fill dim={pr.done}>
                          {pr.done ? (
                            <span className="badge">SPLNENÝ</span>
                          ) : (
                            <>
                              {Object.entries(pr.staff).flatMap(([pid, n]) =>
                                Array.from({ length: n }, (_, k) => <Figure key={pid + k} color={playerColor(g.players, pid)} size="30%" />),
                              )}
                              {pending.map((r) => (
                                <span key={r.id} style={{ opacity: 0.45, width: '30%', display: 'flex' }} title="Čaká na súhlas majiteľa">
                                  <Figure color={playerColor(g.players, r.from)} size="100%" />
                                </span>
                              ))}
                            </>
                          )}
                          </CardView>
                        </div>
                        {hit.length > 0 && (
                          <span className="badge hit-badge" title={hit.map((h) => `${byId(g, h.by).name}: odstránený poslanec hráča ${byId(g, h.target).name}`).join(', ')}>
                            {hit.some((h) => h.blocked) ? 'ZABLOKOVANÝ' : `−${hit.length} poslanec`}
                          </span>
                        )}
                        {!pr.done && (
                          <div className="slot-ctl">
                            <span title="Poslanci na sľube / potrebných">
                              {total}/{value}
                              {total >= value ? ' ✓' : ''}
                            </span>
                            {committees && me && (
                              <>
                                <button
                                  disabled={myIdle <= 0 || myPending || refused}
                                  title={refused ? 'Tvoja pomoc je tento rok odmietnutá' : owner.id === me.id ? 'Pridať poslanca' : 'Požiadať o pridanie poslanca'}
                                  onClick={() => act({ type: 'place', cardId: pr.cardId })}
                                >
                                  +
                                </button>
                                <button disabled={mine <= 0 && !myPending} onClick={() => act({ type: 'unplace', cardId: pr.cardId })}>
                                  −
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {showOppControls ? (
                    <OppControls g={g} me={me!} idle={myIdle} act={act} />
                  ) : (
                    opp && (
                      <div className="gov-slot">
                        <CardView src="/ui/back.webp" fill zoom={false}>
                          {Array.from({ length: opp.count }, (_, k) => (
                            <Figure key={k} color={playerColor(g.players, owner.id)} size="30%" />
                          ))}
                        </CardView>
                        <div className="slot-ctl muted">opozičná aktivita</div>
                      </div>
                    )
                  )}
                  {!list.length && !opp && !showOppControls && <span className="muted" style={{ alignSelf: 'center' }}>Žiadne vyložené sľuby.</span>}
                </div>
              </div>
            );
          })}
      </div>

      {myRequests.length > 0 && (
        <Modal title="Žiadosť o pomoc so sľubom" minimizable aside={<Timer small />}>
          <span className="muted">Ak prijmeš, poslanec zostane na tvojom sľube. Odmietnutý hráč ťa o tento sľub tento rok už nepožiada.</span>
          {myRequests.map((r) => (
            <div key={r.id} className="row" style={{ justifyContent: 'space-between' }}>
              <span className="row">
                <CardView id={r.cardId} width={56} />
                <span>
                  <PlayerChip p={byId(g, r.from)} players={g.players} me={g.me} /> chce dať poslanca na <strong>{CARD_BY_ID[r.cardId]?.name}</strong>
                </span>
              </span>
              <span className="row">
                <button className="ok" onClick={() => act({ type: 'respond', requestId: r.id, accept: true })}>
                  Prijať
                </button>
                <button className="danger" onClick={() => act({ type: 'respond', requestId: r.id, accept: false })}>
                  Odmietnuť
                </button>
              </span>
            </div>
          ))}
        </Modal>
      )}
      {gov.step === 'briefing' && <CriticizeDialog g={g} me={me} act={act} />}
      {gov.step === 'caucus' && me?.premier && <CaucusDialog g={g} act={act} />}
      {gov.step === 'voting' && <VoteDialog g={g} me={me} act={act} />}
      {gov.step === 'result' && <VoteResultDialog g={g} />}
    </>
  );
}

/** How the revealed opposition cards were scored (rules from the booklet). */
function briefingRule(k: number, a: number): string {
  if (a === 0 && k === 1) return 'Osamotená kritika nezískava body, iba odstráni 1 poslanca zo sľubu.';
  if (a === 0) return 'Kritici sa zhodli: každý získa bod za svojho poslanca na karte a odstráni 1 poslanca zo sľubu.';
  if (a === 1 && k === 0) return 'Antikampaň bez súpera: bod za každého vlastného poslanca na karte.';
  if (a === 1) return 'Antikampaň podrazila kritiku: body za poslancov na oboch kartách. Kritik iba odstraňuje poslanca.';
  if (k === 0) return 'Antikampane sa navzájom zrušili: nikto nezískava body.';
  return 'Antikampane získavajú body iba za poslancov kritiky. Kritik iba odstraňuje poslanca.';
}

function BriefingStage({ g }: { g: PlayerView }) {
  const gov = g.gov!;
  const revealed = Object.entries(gov.revealed ?? {});
  const br = gov.briefing && gov.briefing.year === gov.year ? gov.briefing : null;
  const k = revealed.filter(([, o]) => o.card === 'kritika').length;
  return (
    <div className="panel briefing-stage">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h3 style={{ margin: 0 }}>Tlačový brífing · rok {gov.year}</h3>
        <span className="muted" style={{ fontSize: 12 }}>
          {briefingRule(k, revealed.length - k)}
        </span>
      </div>
      <div className={`brief-items${revealed.length > 2 ? ' many' : ''}`}>
        {revealed.map(([pid, o]) => {
          const pts = br?.points[pid] ?? 0;
          const removals = br?.removals.filter((r) => r.by === pid) ?? [];
          const choosing = gov.pendingRemovals.includes(pid);
          return (
            <div key={pid} className="brief-item" style={{ '--pc': playerColor(g.players, pid) } as React.CSSProperties}>
              <CardView src={`/ui/${o.card}.webp`} fill>
                {Array.from({ length: o.count }, (_, i) => (
                  <Figure key={i} color={playerColor(g.players, pid)} size="30%" />
                ))}
              </CardView>
              <div className="col" style={{ gap: 4, minWidth: 0 }}>
                <PlayerChip p={byId(g, pid)} players={g.players} me={g.me} />
                <span>
                  <strong>{o.card === 'kritika' ? 'Kritika' : 'Antikampaň'}</strong> · {o.count} posl.
                </span>
                <strong className={pts ? 'gain' : 'muted'}>{pts ? `+${pts} b.` : 'bez bodov'}</strong>
                {choosing && <span className="muted">Vyberá, koho poslanca odstráni…</span>}
                {removals.map((r, i) => (
                  <span key={i} className="removal">
                    <CardView id={r.cardId} width={40} />
                    <span>
                      −1 poslanec: <strong>{byId(g, r.target).name}</strong>, sľub <strong>{CARD_BY_ID[r.cardId]?.name}</strong>
                      {r.blocked && <span className="badge hit-badge">ZABLOKOVANÝ</span>}
                    </span>
                  </span>
                ))}
                {o.card === 'kritika' && !choosing && !removals.length && br && (
                  <span className="muted">Nikoho neodstraňuje.</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GovStrip({ g, me, act, myIdle }: { g: PlayerView; me: PublicPlayer | null; act: Act; myIdle: number }) {
  const gov = g.gov!;
  const live = g.players.filter((p) => !p.eliminated);
  if (gov.step === 'committees')
    return (
      <>
        {me ? (
          <span className="row">
            Tvoji poslanci: <strong>{me.seats}</strong> · voľní:
            {Array.from({ length: Math.max(myIdle, 0) }, (_, k) => (
              <Figure key={k} color={playerColor(g.players, me.id)} size={20} />
            ))}
            <strong>{myIdle}</strong>
          </span>
        ) : (
          <span />
        )}
        <span className="muted strip-hint" style={{ fontSize: 12 }}>
          + pridá poslanca, − ho vráti. Na cudzí sľub so súhlasom majiteľa.
        </span>
        {me && (
          <span className="row">
            <span className="muted">
              Pripravení: {gov.ready.length}/{live.length}
            </span>
            <button
              className={gov.ready.includes(me.id) ? '' : 'primary'}
              onClick={() => act({ type: 'ready', ready: !gov.ready.includes(me.id) })}
            >
              {gov.ready.includes(me.id) ? 'Ešte nie som hotový' : 'Hotovo'}
            </button>
          </span>
        )}
      </>
    );
  if (gov.step === 'caucus') {
    const premier = live.find((p) => p.premier);
    return (
      <span className="row">
        <strong>Na hlasovanie:</strong>
        {gov.agenda.map((id, i) => (
          <span key={id} className="row" style={{ gap: 4 }}>
            {i + 1}. <CardView id={id} width={36} />
          </span>
        ))}
        {!gov.agenda.length && <span className="muted">Žiadny sľub nie je pripravený.</span>}
        <span className="muted">Poradie určuje premiér {premier?.name}. Ešte môžete diskutovať.</span>
      </span>
    );
  }
  const id = gov.agenda[gov.voteIdx];
  return (
    <span className="row">
      <strong>
        Hlasovanie {gov.voteIdx + 1}/{gov.agenda.length}:
      </strong>
      {id && (
        <>
          <CardView id={id} width={36} />
          <span>
            {CARD_BY_ID[id]?.name} ({byId(g, gov.promises[id]!.owner).name})
          </span>
        </>
      )}
      <span className="muted">Hlasovali: {gov.voted.map((v) => byId(g, v).name).join(', ') || '—'}</span>
    </span>
  );
}

function OppControls({ g, me, idle, act }: { g: PlayerView; me: PublicPlayer; idle: number; act: Act }) {
  const cur = g.gov!.opp[me.id];
  const [card, setCard] = useState<'kritika' | 'antikampan'>(cur?.card ?? 'antikampan');
  const count = cur?.count ?? 0;
  const max = idle + count;
  const save = (c: 'kritika' | 'antikampan', n: number) => act({ type: 'setOpposition', card: c, count: n });
  return (
    <div className="gov-slot">
      <CardView src={`/ui/${card}.webp`} fill>
        {Array.from({ length: count }, (_, k) => (
          <Figure key={k} color={playerColor(g.players, me.id)} size="30%" />
        ))}
      </CardView>
      <div className="slot-ctl">
        <button
          title={`Prepnúť na ${card === 'kritika' ? 'Antikampaň' : 'Konštruktívnu kritiku'}`}
          onClick={() => {
            const next = card === 'kritika' ? 'antikampan' : 'kritika';
            setCard(next);
            if (count > 0) void save(next, count);
          }}
        >
          ⇄
        </button>
        <button disabled={count <= 0} onClick={() => save(card, count - 1)}>
          −
        </button>
        <strong>{count}</strong>
        <button disabled={count >= max} onClick={() => save(card, count + 1)}>
          +
        </button>
      </div>
    </div>
  );
}

function CriticizeDialog({ g, me, act }: { g: PlayerView; me: PublicPlayer | null; act: Act }) {
  const gov = g.gov!;
  if (!me || !gov.pendingRemovals.includes(me.id)) return null;
  const targets = Object.values(gov.promises).flatMap((pr) =>
    pr.done ? [] : Object.entries(pr.staff).filter(([t, n]) => t !== me.id && n > 0).map(([t]) => ({ cardId: pr.cardId, target: t })),
  );
  return (
    <Modal
      title="Konštruktívna kritika"
      minimizable
      aside={<Timer small />}
      footer={<button onClick={() => act({ type: 'skipCriticize' })}>Neodstrániť nikoho</button>}
    >
      <span>Môžeš odstrániť 1 poslanca iného hráča z pripravovaného sľubu.</span>
      <div className="pick-list">
        {targets.map((t) => (
          <button key={t.cardId + t.target} className="pick-player" onClick={() => act({ type: 'criticize', ...t })}>
            <Figure color={playerColor(g.players, t.target)} size={22} />
            {byId(g, t.target).name} · {CARD_BY_ID[t.cardId]?.name}
          </button>
        ))}
        {!targets.length && <span className="muted">Nie je koho odstrániť.</span>}
      </div>
    </Modal>
  );
}

function CaucusDialog({ g, act }: { g: PlayerView; act: Act }) {
  const gov = g.gov!;
  const [order, setOrder] = useState(gov.agenda);
  useEffect(() => setOrder((o) => (sameCards(o, gov.agenda) ? o : gov.agenda)), [gov.agenda]);
  const move = (i: number, d: number) =>
    setOrder((o) => {
      const a = o.slice();
      const j = i + d;
      if (j < 0 || j >= a.length) return a;
      [a[i], a[j]] = [a[j]!, a[i]!];
      return a;
    });
  return (
    <Modal
      title="Urči poradie hlasovania"
      minimizable
      wide
      aside={<Timer small />}
      footer={
        <button className="primary" onClick={() => act({ type: 'order', cardIds: order })}>
          Potvrdiť poradie
        </button>
      }
    >
      <span className="muted">Ako premiér určuješ, v akom poradí sa bude o sľuboch hlasovať.</span>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        {order.map((id, i) => (
          <div key={id} className="col" style={{ alignItems: 'center' }}>
            <strong>{i + 1}.</strong>
            <CardView id={id} width={120} />
            <span className="muted" style={{ fontSize: 12 }}>
              {byId(g, gov.promises[id]!.owner).name}
            </span>
            <div className="row" style={{ gap: 4 }}>
              <button className="small" onClick={() => move(i, -1)}>
                ←
              </button>
              <button className="small" onClick={() => move(i, 1)}>
                →
              </button>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}

function VoteDialog({ g, me, act }: { g: PlayerView; me: PublicPlayer | null; act: Act }) {
  const gov = g.gov!;
  const id = gov.agenda[gov.voteIdx];
  if (!id || !me || me.eliminated || gov.voted.includes(me.id)) return null;
  const pr = gov.promises[id]!;
  const owner = byId(g, pr.owner);
  const c = CARD_BY_ID[id];
  return (
    <Modal title={`Hlasovanie ${gov.voteIdx + 1}/${gov.agenda.length}`} minimizable aside={<Timer small />} key={id}>
      <div className="card-dialog">
        <CardView id={id} zoom={false} />
        <div className="col">
          <h3 style={{ margin: 0 }}>{c?.name}</h3>
          <span>
            Sľub hráča <PlayerChip p={owner} players={g.players} me={g.me} /> · hodnota {c?.value ?? 1}
          </span>
          <span className="row" style={{ gap: 2 }}>
            Na sľube:
            {Object.entries(pr.staff).flatMap(([pid, n]) =>
              Array.from({ length: n }, (_, k) => <Figure key={pid + k} color={playerColor(g.players, pid)} size={22} />),
            )}
          </span>
          <span className="muted">Hlasovali: {gov.voted.map((v) => byId(g, v).name).join(', ') || '—'}</span>
        </div>
      </div>
      <div className="vote-cards">
        <VoteCard yes onClick={() => act({ type: 'vote', yes: true })} />
        <VoteCard yes={false} onClick={() => act({ type: 'vote', yes: false })} />
      </div>
    </Modal>
  );
}

function Ended({ g, onLobby }: { g: PlayerView; onLobby: (() => Promise<void>) | null }) {
  const sorted = g.players.slice().sort((a, b) => b.points - a.points);
  const [busy, setBusy] = useState(false);
  return (
    <div className="panel center-panel" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <h2>Výsledné poradie</h2>
      {sorted.map((p, i) => (
        <div key={p.id} className="row" style={{ fontSize: 24 }}>
          {i + 1}. <PlayerChip p={p} players={g.players} me={g.me} /> <strong>{p.points} b.</strong>
          {g.winners.includes(p.id) && <span className="badge">VÍŤAZ</span>}
        </div>
      ))}
      <div className="row" style={{ marginTop: 16 }}>
        {onLobby && (
          <button
            className="primary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await onLobby();
              setBusy(false);
            }}
          >
            Späť do lobby (rovnakí hráči)
          </button>
        )}
        <Link className="button" href="/">
          Hlavná stránka
        </Link>
      </div>
    </div>
  );
}
