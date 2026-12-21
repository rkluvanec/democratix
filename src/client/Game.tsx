'use client';

import { useEffect, useMemo, useState } from 'react';
import { CARD_BY_ID, TARGET_RULE, type CardDef, type Effect, type EffectOp } from '@/engine/cards';
import type { Action, PlayParams } from '@/engine/engine';
import { ORIENTATIONS, spectrum } from '@/engine/orientations';
import type { PlayerView, PublicPlayer } from '@/engine/view';
import { BOT_LEVEL_NAME, type BotLevel, type ChatMessage } from './api';
import { BotBadge, Chat } from './Chat';
import { CardView, ComboBadge, Figure, Img, PlayerChip, goalImage, playerColor } from './ui';

type Act = (a: Action) => Promise<void>;

interface Props {
  g: PlayerView;
  act: Act;
  clockOffset: number;
  chat: ChatMessage[];
  bots: Record<string, BotLevel>;
  sendChat: ((text: string) => Promise<boolean>) | null;
}

const PHASE_NAME: Record<string, string> = {
  setup: 'Príprava pred hrou',
  campaign: 'Predvolebná kampaň',
  coalition: 'Voľby a skladanie koalície',
  government: 'Vládne obdobie',
  ended: 'Koniec hry',
};
const STEP_NAME: Record<string, string> = {
  committees: 'Parlamentné výbory',
  briefing: 'Tlačový brífing',
  caucus: 'Poslanecké grémium',
  voting: 'Parlament hlasuje',
};
const STEP_HINT: Record<string, string> = {
  committees: 'Rozmiestnite poslancov na sľuby a opozičné aktivity.',
  briefing: 'Opoziční hráči odhalia svoje aktivity a vyhodnotia ich výsledok.',
  caucus: 'Premiér určuje poradie hlasovania o pripravených sľuboch.',
  voting: 'Premiér vedie hlasovanie. Hráči už nesmú diskutovať!',
};

function useCountdown(deadline: number | null, offset: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  if (deadline === null) return null;
  return Math.max(0, Math.ceil((deadline - (now + offset)) / 1000));
}

const byId = (g: PlayerView, id: string) => g.players.find((p) => p.id === id)!;
const voters = (g: PlayerView, id: string) => g.board.filter((c) => c === id).length;

export function Game({ g, act, clockOffset, chat, bots, sendChat }: Props) {
  const me = g.players.find((p) => p.id === g.me) ?? null;
  const secs = useCountdown(g.deadline, clockOffset);
  return (
    <div className="game">
      <div className="col" style={{ gap: 12, minWidth: 0 }}>
        <div className="panel row" style={{ justifyContent: 'space-between' }}>
          <div className="col" style={{ gap: 2 }}>
            <h2 style={{ margin: 0, fontSize: 24 }}>
              {PHASE_NAME[g.phase]}
              {g.phase === 'government' && g.gov ? ` · ${STEP_NAME[g.gov.step]}` : ''}
            </h2>
            {g.phase === 'government' && g.gov && <span className="muted">{STEP_HINT[g.gov.step]}</span>}
          </div>
          <div className="row" style={{ gap: 14 }}>
            {g.phase === 'government' && g.gov && <YearTrack year={g.gov.year} />}
            {secs !== null && (
              <span style={{ fontSize: 28, fontWeight: 900, fontVariantNumeric: 'tabular-nums', color: secs <= 10 ? '#ff5a5f' : '#fff' }}>
                {secs}s
              </span>
            )}
          </div>
        </div>
        {g.phase === 'setup' && <Setup me={me} act={act} />}
        {g.phase === 'campaign' && <Campaign g={g} me={me} act={act} />}
        {g.phase === 'coalition' && <Coalition g={g} me={me} act={act} />}
        {g.phase === 'government' && <Government g={g} me={me} act={act} />}
        {g.phase === 'ended' && <Ended g={g} />}
      </div>
      <div className="col" style={{ gap: 12 }}>
        <Players g={g} bots={bots} />
        <Chat
          chat={chat}
          players={g.players}
          send={sendChat}
          disabled={g.phase === 'government' && g.gov?.step === 'voting' ? 'Počas hlasovania sa nediskutuje' : undefined}
        />
        {me && (
          <div className="panel col">
            <h3>Tvoja strana</h3>
            <Img src={goalImage(me.combo)} width={290} alt="Cieľová karta" style={{ width: '100%', height: 'auto' }} />
          </div>
        )}
        {g.phase === 'campaign' && (
          <div className="panel">
            <Img src="/ui/pomocky.webp" width={290} alt="Pomôcky" style={{ width: '100%', height: 'auto' }} />
          </div>
        )}
        <Log g={g} />
      </div>
    </div>
  );
}

function YearTrack({ year }: { year: number }) {
  return (
    <div className="row" style={{ gap: 4 }}>
      {[1, 2, 3, 4].map((y) => (
        <span
          key={y}
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 900,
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

function Players({ g, bots }: { g: PlayerView; bots: Record<string, BotLevel> }) {
  return (
    <div className="panel col">
      <h3>Hráči</h3>
      {g.players.map((p) => (
        <div key={p.id} className="col" style={{ gap: 3, borderBottom: '1px solid var(--line)', paddingBottom: 8 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <PlayerChip p={p} players={g.players} me={g.me} />
            <span className="row" style={{ gap: 4 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/ui/zeton_1.webp" width={20} height={20} alt="" />
              <strong>{p.points}</strong>
            </span>
          </div>
          <div className="row" style={{ gap: 4 }}>
            {bots[p.id] && <BotBadge level={BOT_LEVEL_NAME[bots[p.id]!]} />}
            <ComboBadge combo={p.combo} />
            {p.premier && <span className="badge" style={{ background: 'var(--blue)', color: '#fff' }}>PREMIÉR</span>}
            {p.role && <span className="badge">{p.role === 'coalition' ? 'KOALÍCIA' : 'OPOZÍCIA'}</span>}
            {p.eliminated && <span className="badge" style={{ background: '#444', color: '#fff' }}>MIMO HRY</span>}
          </div>
          <div className="muted" style={{ fontSize: 12 }}>
            {[ORIENTATIONS[p.econ].name, ORIENTATIONS[p.social].name, p.extra && ORIENTATIONS[p.extra].name].filter(Boolean).join(' · ')}
          </div>
          <div className="muted" style={{ fontSize: 12 }}>
            {g.phase === 'campaign'
              ? `voliči ${voters(g, p.id)} · ruka ${p.handCount} · balíček ${p.deckCount} · sľuby ${p.promises.length}`
              : `poslanci ${p.seats}`}
          </div>
          {g.phase === 'campaign' && (p.restrict.noPromise || p.restrict.onlyPromise || p.restrict.noDraw) && (
            <div style={{ fontSize: 12, color: '#ffb4b4' }}>
              {p.restrict.noPromise && 'Nemôže zahrať sľub. '}
              {p.restrict.onlyPromise && 'Môže zahrať iba sľub. '}
              {p.restrict.noDraw && 'Nebude ťahať kartu.'}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function Log({ g }: { g: PlayerView }) {
  return (
    <div className="panel col" style={{ maxHeight: 360, overflow: 'auto', fontSize: 12 }}>
      <h3>Priebeh hry</h3>
      {g.log
        .slice()
        .reverse()
        .map((l, i) => (
          <div key={i} className="muted" style={{ color: i === 0 ? '#fff' : undefined }}>
            {l.msg}
          </div>
        ))}
    </div>
  );
}

// ---------------------------------------------------------------------------

function Setup({ me, act }: { me: PublicPlayer | null; act: Act }) {
  if (!me || me.extraOptions.length === 0) return <div className="panel">Čakáme na ostatných hráčov…</div>;
  return (
    <div className="panel col">
      <p>Hráte v troch. Vyber si tretiu orientáciu – dostaneš aj jej balíček kariet:</p>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        {me.extraOptions.map((o) => (
          <div key={o} className="col selectable" onClick={() => act({ type: 'chooseExtra', orientation: o })}>
            <Img src={`/cards/${o}/0.webp`} width={180} alt={ORIENTATIONS[o].name} />
            <button>{ORIENTATIONS[o].name}</button>
          </div>
        ))}
      </div>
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
  size = 520,
  highlight,
  selected,
  onCell,
  mySpectrum,
}: {
  g: PlayerView;
  size?: number;
  highlight?: Set<number>;
  selected?: number[];
  onCell?: (i: number) => void;
  mySpectrum?: Set<number>;
}) {
  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: size, aspectRatio: '1', margin: '0 auto' }}>
      <Img src="/board/front.webp" width={size} alt="Hrací plánik" style={{ width: '100%', height: 'auto', borderRadius: 0 }} />
      {g.board.map((owner, i) => {
        const r = Math.floor(i / 5);
        const c = i % 5;
        const hl = highlight?.has(i);
        const sel = selected?.includes(i);
        return (
          <div
            key={i}
            onClick={hl && onCell ? () => onCell(i) : undefined}
            style={{
              position: 'absolute',
              left: `${(GRID_START + c * GRID_STEP) * 100}%`,
              top: `${(GRID_START + r * GRID_STEP) * 100}%`,
              width: `${GRID_CELL * 100}%`,
              height: `${GRID_CELL * 100}%`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: hl && onCell ? 'pointer' : 'default',
              boxShadow: sel
                ? 'inset 0 0 0 4px #fff, 0 0 14px #fff'
                : hl
                  ? 'inset 0 0 0 3px #fff'
                  : mySpectrum && !mySpectrum.has(i)
                    ? 'inset 0 0 0 999px rgba(0,0,0,.55)'
                    : 'none',
              borderRadius: 2,
            }}
          >
            {owner && (
              <Figure color={playerColor(g.players, owner)} size={Math.round(size * GRID_CELL * 0.72)} title={byId(g, owner).name} />
            )}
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
    return g.players.filter((p) => p.lastActivity && !CARD_BY_ID[p.lastActivity]!.effects.some((e) => e.op === 'repeatLast'));
  if (!rule) return [];
  const mine = voters(g, me.id);
  return g.players.filter(
    (p) => !p.eliminated && (rule === 'any' || p.id !== me.id) && (rule !== 'richer' || voters(g, p.id) > mine),
  );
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

function Campaign({ g, me, act }: { g: PlayerView; me: PublicPlayer | null; act: Act }) {
  const cs = g.campaign!;
  const current = g.players[cs.current]!;
  const myTurn = me?.id === current.id && !cs.pending;
  const pend = cs.pending;
  const myPending = pend && me && pend.player === me.id ? pend : null;

  const [cardId, setCardId] = useState<string | null>(null);
  const [prm, setPrm] = useState<PlayParams>({});
  useEffect(() => {
    setCardId(null);
    setPrm({});
  }, [cs.current, g.log.length]);

  const mySpec = useMemo(() => (me ? new Set(spectrum(me.combo)) : undefined), [me]);
  const card = cardId ? CARD_BY_ID[cardId]! : null;
  const kind = card ? inputKind(card) : 'none';
  // Card whose inputs we collect (the repeated card for repeatLast).
  const repeatTarget = kind === 'repeat' && prm.target ? byId(g, prm.target) : null;
  const inputCard = kind === 'repeat' ? (repeatTarget?.lastActivity ? CARD_BY_ID[repeatTarget.lastActivity]! : null) : card;
  const inputs: PlayParams = kind === 'repeat' ? (prm.sub ?? {}) : prm;
  const setInputs = (f: (p: PlayParams) => PlayParams) =>
    setPrm((cur) => (kind === 'repeat' ? { ...cur, sub: f(cur.sub ?? {}) } : f(cur)));
  const inputKindNow = inputCard ? inputKind(inputCard) : 'none';
  const effect = inputCard?.effects[0];

  // Board highlighting
  let highlight: Set<number> | undefined;
  let onCell: ((i: number) => void) | undefined;
  if (myPending?.type === 'autoVoter' && me) {
    highlight = new Set(spectrum(me.combo).filter((c) => g.board[c] === null));
    onCell = (i) => void act({ type: 'autoVoter', cell: i });
  } else if (myPending?.type === 'removeOwn' && me) {
    highlight = new Set(g.board.flatMap((o, i) => (o === me.id ? [i] : [])));
    onCell = (i) => setPrm((cur) => ({ ...cur, cells: toggle(cur.cells ?? [], i) }));
  } else if (myTurn && me && effect && inputKindNow === 'cells') {
    highlight = new Set(cellPool(g, me, effect));
    const need = cellNeed(g, me, effect);
    onCell = (i) =>
      setInputs((cur) => {
        const cells = toggle(cur.cells ?? [], i);
        return { ...cur, cells: cells.length > need ? cells.slice(1) : cells };
      });
  }
  const selectedCells = myPending?.type === 'removeOwn' ? prm.cells : inputs.cells;

  const ready = (() => {
    if (!card || !me) return false;
    if (kind === 'repeat' && !prm.target) return false;
    if (!inputCard || !effect) return true;
    if (inputKindNow === 'cells') return (inputs.cells?.length ?? 0) === cellNeed(g, me, effect);
    if (inputKindNow === 'target') return !!inputs.target;
    if (inputKindNow === 'pick') return !!inputs.pick;
    return true;
  })();

  const promisesOnTable = g.players.filter((p) => p.promises.length > 0);

  return (
    <>
      <div className="panel row" style={{ justifyContent: 'space-between' }}>
        <span className="row">
          Na ťahu: <PlayerChip p={current} players={g.players} me={g.me} />
          {cs.dir === -1 && <span className="badge">OPAČNÉ PORADIE</span>}
        </span>
        <span>
          Voliči na plániku: <strong>{g.board.filter(Boolean).length} / 15</strong>
        </span>
      </div>

      {pend && !myPending && (
        <div className="panel muted">
          {pend.type === 'removeOwn'
            ? `${byId(g, pend.player).name} vyberá, ktorých ${pend.count} voličov odstráni…`
            : pend.type === 'autoVoter'
              ? `${byId(g, pend.player).name} umiestňuje voliča…`
              : `${byId(g, pend.player).name} prezerá svoj balíček…`}
        </div>
      )}

      {myPending && <PendingPanel g={g} me={me!} pend={myPending} prm={prm} act={act} />}

      <div className="panel">
        <Board g={g} highlight={highlight} selected={selectedCells} onCell={onCell} mySpectrum={mySpec} />
        <div className="row muted" style={{ justifyContent: 'center', fontSize: 12, marginTop: 6 }}>
          Tvoje spektrum je zvýraznené.
          {g.players.map((p) => (
            <span key={p.id} className="row" style={{ gap: 2 }}>
              <Figure color={playerColor(g.players, p.id)} size={14} /> {p.name}: {voters(g, p.id)}
            </span>
          ))}
        </div>
      </div>

      {me && (
        <div className="panel col">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h3>Tvoja ruka</h3>
            {myTurn && <span className="badge">SI NA ŤAHU</span>}
          </div>
          <div className="row" style={{ alignItems: 'flex-end', gap: 12, minHeight: 230 }}>
            {(me.hand ?? []).map((id) => (
              <CardView
                key={id}
                id={id}
                width={150}
                selected={id === cardId}
                onClick={myTurn ? () => (setCardId(id), setPrm({})) : undefined}
              />
            ))}
          </div>
          {myTurn && card && (
            <div className="panel col" style={{ background: '#000' }}>
              <strong>{card.name}</strong>
              <span className="muted">{card.text}</span>
              {kind === 'repeat' && (
                <TargetPicker
                  label="Koho aktivitu zopakuješ?"
                  options={targetOptions(g, me, 'repeatLast')}
                  value={prm.target}
                  extra={(p) => (p.lastActivity ? CARD_BY_ID[p.lastActivity]!.name : '')}
                  onPick={(t) => setPrm({ target: t, sub: {} })}
                  g={g}
                />
              )}
              {kind === 'repeat' && inputCard && (
                <span>
                  Opakuješ: <strong>{inputCard.name}</strong> – {inputCard.text}
                </span>
              )}
              {effect && inputKindNow === 'cells' && (
                <span>
                  Vyber na plániku {cellNeed(g, me, effect)} {effect.op === 'removeVoter' ? 'voliča na odstránenie' : 'políčka'} ({inputs.cells?.length ?? 0} vybraných).
                </span>
              )}
              {effect && inputKindNow === 'target' && (
                <TargetPicker
                  label="Vyber hráča:"
                  options={targetOptions(g, me, effect.op)}
                  value={inputs.target}
                  onPick={(t) => setInputs((cur) => ({ ...cur, target: t }))}
                  g={g}
                />
              )}
              {effect && inputKindNow === 'pick' && (
                <div className="col">
                  <span>Vyber kartu z odhadzovacieho balíčka:</span>
                  <div className="row">
                    {(me.discard ?? []).map((id) => (
                      <CardView key={id} id={id} width={100} selected={inputs.pick === id} onClick={() => setInputs((cur) => ({ ...cur, pick: id }))} />
                    ))}
                  </div>
                </div>
              )}
              <div className="row">
                <button className="primary" disabled={!ready} onClick={() => act({ type: 'play', cardId: card.id, ...prm })}>
                  Zahrať kartu
                </button>
                <button onClick={() => act({ type: 'discard', cardId: card.id })}>Odhodiť</button>
                <button onClick={() => (setCardId(null), setPrm({}))}>Zrušiť</button>
              </div>
            </div>
          )}
        </div>
      )}

      {promisesOnTable.length > 0 && (
        <div className="panel col">
          <h3>Vyložené sľuby</h3>
          {promisesOnTable.map((p) => (
            <div key={p.id} className="row" style={{ alignItems: 'center' }}>
              <span style={{ width: 120 }}>
                <PlayerChip p={p} players={g.players} me={g.me} />
              </span>
              {p.promises.map((id) => (
                <CardView key={id} id={id} width={80} />
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

const toggle = (arr: number[], i: number) => (arr.includes(i) ? arr.filter((x) => x !== i) : [...arr, i]);

function TargetPicker({
  label,
  options,
  value,
  onPick,
  extra,
  g,
}: {
  label: string;
  options: PublicPlayer[];
  value?: string;
  onPick: (id: string) => void;
  extra?: (p: PublicPlayer) => string;
  g: PlayerView;
}) {
  return (
    <div className="row">
      <span>{label}</span>
      {options.map((p) => (
        <button key={p.id} className={value === p.id ? 'primary' : ''} onClick={() => onPick(p.id)}>
          <span className="row" style={{ gap: 4 }}>
            <Figure color={playerColor(g.players, p.id)} size={16} />
            {p.name}
            {extra && <span style={{ fontWeight: 400 }}>· {extra(p)}</span>}
          </span>
        </button>
      ))}
      {!options.length && <span className="muted">Nie je koho vybrať.</span>}
    </div>
  );
}

function PendingPanel({
  g,
  me,
  pend,
  prm,
  act,
}: {
  g: PlayerView;
  me: PublicPlayer;
  pend: NonNullable<NonNullable<PlayerView['campaign']>['pending']>;
  prm: PlayParams;
  act: Act;
}) {
  const [order, setOrder] = useState<string[]>(pend.type === 'reorder' ? pend.cards : []);
  useEffect(() => {
    if (pend.type === 'reorder') setOrder(pend.cards);
  }, [pend]);
  if (pend.type === 'autoVoter')
    return <div className="panel">Všetky sľuby sú zahraté – klikni na voľné políčko svojho spektra a získaj voliča.</div>;
  if (pend.type === 'removeOwn')
    return (
      <div className="panel col">
        <span>
          Musíš odstrániť <strong>{pend.count}</strong> svojich voličov. Vyber ich na plániku.
        </span>
        <button
          className="primary"
          disabled={(prm.cells?.length ?? 0) !== pend.count}
          onClick={() => act({ type: 'removeOwn', cells: prm.cells ?? [] })}
        >
          Odstrániť
        </button>
      </div>
    );
  if (pend.type === 'reorder') {
    const move = (i: number, d: number) =>
      setOrder((o) => {
        const a = o.slice();
        const j = i + d;
        if (j < 0 || j >= a.length) return a;
        [a[i], a[j]] = [a[j]!, a[i]!];
        return a;
      });
    return (
      <div className="panel col">
        <span>Zoraď vrchné karty balíčka (vľavo = navrchu):</span>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          {order.map((id, i) => (
            <div key={id} className="col" style={{ alignItems: 'center' }}>
              <CardView id={id} width={110} />
              <div className="row" style={{ gap: 4 }}>
                <button onClick={() => move(i, -1)}>←</button>
                <button onClick={() => move(i, 1)}>→</button>
              </div>
            </div>
          ))}
        </div>
        <button className="primary" onClick={() => act({ type: 'reorder', order })}>
          Potvrdiť poradie
        </button>
      </div>
    );
  }
  return (
    <div className="panel col">
      <span>Vyber si kartu z balíčka:</span>
      <div className="row">
        {(me.deck ?? []).map((id) => (
          <CardView key={id} id={id} width={100} onClick={() => act({ type: 'pickFromDeck', cardId: id })} />
        ))}
      </div>
      {g.players.length === 0 && null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Coalition
// ---------------------------------------------------------------------------

function Coalition({ g, me, act }: { g: PlayerView; me: PublicPlayer | null; act: Act }) {
  const cs = g.coalition!;
  const proposer = byId(g, cs.order[cs.idx]!);
  const need = Math.floor(g.players.reduce((a, p) => a + p.seats, 0) / 2) + 1;
  const [members, setMembers] = useState<string[]>([]);
  const [premier, setPremier] = useState<string>('');
  useEffect(() => {
    if (me) {
      setMembers([me.id]);
      setPremier(me.id);
    }
  }, [cs.idx, cs.round, me?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const seats = members.reduce((a, m) => a + (g.players.find((p) => p.id === m)?.seats ?? 0), 0);
  const pr = cs.proposal;

  return (
    <>
      <div className="panel col">
        <h3>Výsledky volieb · väčšina: {need} poslancov</h3>
        {cs.order.map((id, i) => {
          const p = byId(g, id);
          return (
            <div key={id} className="row" style={{ fontSize: 18 }}>
              <span style={{ width: 24 }}>{i + 1}.</span>
              <span style={{ width: 160 }}>
                <PlayerChip p={p} players={g.players} me={g.me} />
              </span>
              <span className="row" style={{ gap: 0 }}>
                {Array.from({ length: p.seats }, (_, k) => (
                  <Figure key={k} color={playerColor(g.players, p.id)} size={26} />
                ))}
              </span>
              <span className="muted">{p.seats}</span>
            </div>
          );
        })}
        <span className="muted">
          Kolo návrhov {Math.min(cs.round, 2)} / 2 · navrhuje: <strong style={{ color: '#fff' }}>{proposer.name}</strong>
        </span>
      </div>
      {pr ? (
        <div className="panel col">
          <span style={{ fontSize: 18 }}>
            <strong>{byId(g, pr.by).name}</strong> navrhuje koalíciu{' '}
            <strong>{pr.members.map((m) => byId(g, m).name).join(' + ')}</strong> · premiér <strong>{byId(g, pr.premier).name}</strong>
          </span>
          <div className="row">
            {pr.members.map((m) => (
              <span key={m} className="badge" style={{ background: m in pr.votes ? (pr.votes[m] ? '#2e8b3a' : 'var(--red)') : '#444', color: '#fff' }}>
                {byId(g, m).name}: {m in pr.votes ? (pr.votes[m] ? 'ÁNO' : 'NIE') : '…'}
              </span>
            ))}
          </div>
          {me && pr.members.includes(me.id) && !(me.id in pr.votes) && (
            <div className="row">
              <VoteCard yes onClick={() => act({ type: 'voteProposal', accept: true })} />
              <VoteCard yes={false} onClick={() => act({ type: 'voteProposal', accept: false })} />
            </div>
          )}
        </div>
      ) : me && proposer.id === me.id ? (
        <div className="panel col">
          <h3>Navrhni koalíciu a premiéra</h3>
          {cs.order.map((id) => {
            const p = byId(g, id);
            return (
              <div key={id} className="row">
                <label className="row" style={{ width: 220 }}>
                  <input
                    type="checkbox"
                    checked={members.includes(id)}
                    disabled={id === me.id}
                    onChange={(e) => setMembers((cur) => (e.target.checked ? [...cur, id] : cur.filter((x) => x !== id)))}
                  />
                  {p.name} ({p.seats})
                </label>
                <label className="row muted">
                  <input type="radio" name="premier" checked={premier === id} disabled={!members.includes(id)} onChange={() => setPremier(id)} />
                  premiér
                </label>
              </div>
            );
          })}
          <div className="row">
            <button className="primary" disabled={seats < need || !members.includes(premier)} onClick={() => act({ type: 'propose', members, premier })}>
              Navrhnúť ({seats} poslancov)
            </button>
            <button onClick={() => act({ type: 'skipProposal' })}>Preskočiť</button>
          </div>
        </div>
      ) : (
        <div className="panel muted">Čakáme na návrh hráča {proposer.name}…</div>
      )}
    </>
  );
}

function VoteCard({ yes, onClick }: { yes: boolean; onClick: () => void }) {
  return (
    <div className="selectable" onClick={onClick}>
      <Img src={yes ? '/ui/ano.webp' : '/ui/nie.webp'} width={150} alt={yes ? 'Áno' : 'Nie'} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Government
// ---------------------------------------------------------------------------

function Government({ g, me, act }: { g: PlayerView; me: PublicPlayer | null; act: Act }) {
  const gov = g.gov!;
  const promises = Object.values(gov.promises);
  const placedCount = (pid: string) =>
    promises.reduce((a, pr) => a + (pr.staff[pid] ?? 0), 0) + (gov.opp[pid]?.count ?? 0) + gov.requests.filter((r) => r.from === pid).length;
  const myIdle = me ? me.seats - placedCount(me.id) : 0;
  const committees = gov.step === 'committees';

  return (
    <>
      {me && (
        <div className="panel row" style={{ justifyContent: 'space-between' }}>
          <span className="row">
            Tvoji poslanci: <strong>{me.seats}</strong> · nečinní:
            {Array.from({ length: Math.max(myIdle, 0) }, (_, k) => (
              <Figure key={k} color={playerColor(g.players, me.id)} size={20} />
            ))}
            <strong>{myIdle}</strong>
          </span>
          {committees && (
            <span className="row">
              <span className="muted">Pripravení: {gov.ready.length}/{g.players.filter((p) => !p.eliminated).length}</span>
              <button
                className={gov.ready.includes(me.id) ? '' : 'primary'}
                onClick={() => act({ type: 'ready', ready: !gov.ready.includes(me.id) })}
              >
                {gov.ready.includes(me.id) ? 'Ešte nie som hotový' : 'Hotovo'}
              </button>
            </span>
          )}
        </div>
      )}

      {committees && me && gov.requests.some((r) => gov.promises[r.cardId]?.owner === me.id) && (
        <div className="panel col">
          <h3>Žiadosti o pomoc so sľubmi</h3>
          {gov.requests
            .filter((r) => gov.promises[r.cardId]?.owner === me.id)
            .map((r) => (
              <div key={r.id} className="row">
                <PlayerChip p={byId(g, r.from)} players={g.players} me={g.me} /> chce dať poslanca na <strong>{CARD_BY_ID[r.cardId]?.name}</strong>
                <button className="ok" onClick={() => act({ type: 'respond', requestId: r.id, accept: true })}>
                  Prijať
                </button>
                <button className="danger" onClick={() => act({ type: 'respond', requestId: r.id, accept: false })}>
                  Odmietnuť
                </button>
              </div>
            ))}
        </div>
      )}

      {committees && me?.role === 'opposition' && <OppPicker g={g} me={me} idle={myIdle} act={act} />}
      {gov.step === 'briefing' && <Briefing g={g} me={me} act={act} />}
      {gov.step === 'caucus' && <Caucus g={g} me={me} act={act} />}
      {gov.step === 'voting' && <Voting g={g} me={me} act={act} />}

      {g.players
        .filter((p) => !p.eliminated)
        .map((owner) => {
          const list = promises.filter((pr) => pr.owner === owner.id);
          const opp = gov.opp[owner.id];
          return (
            <div key={owner.id} className="panel col">
              <div className="row">
                <PlayerChip p={owner} players={g.players} me={g.me} />
                <ComboBadge combo={owner.combo} />
                {owner.premier && <span className="badge" style={{ background: 'var(--blue)', color: '#fff' }}>PREMIÉR</span>}
              </div>
              <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
                {list.map((pr) => {
                  const total = Object.values(pr.staff).reduce((a, b) => a + b, 0);
                  const pending = gov.requests.filter((r) => r.cardId === pr.cardId);
                  const mine = me ? (pr.staff[me.id] ?? 0) : 0;
                  const myPending = me ? pending.some((r) => r.from === me.id) : false;
                  const value = CARD_BY_ID[pr.cardId]?.value ?? 1;
                  return (
                    <div key={pr.cardId} className="col" style={{ gap: 4, alignItems: 'center' }}>
                      {pr.done ? (
                        <div style={{ position: 'relative' }}>
                          <Img src="/ui/back.webp" width={120} alt="Splnený sľub" />
                          <span className="badge" style={{ position: 'absolute', bottom: 8, left: 8 }}>
                            SPLNENÝ
                          </span>
                        </div>
                      ) : (
                        <CardView id={pr.cardId} width={120}>
                          {Object.entries(pr.staff).flatMap(([pid, n]) =>
                            Array.from({ length: n }, (_, k) => <Figure key={pid + k} color={playerColor(g.players, pid)} size={32} />),
                          )}
                          {pending.map((r) => (
                            <span key={r.id} style={{ opacity: 0.45 }}>
                              <Figure color={playerColor(g.players, r.from)} size={32} />
                            </span>
                          ))}
                        </CardView>
                      )}
                      {!pr.done && (
                        <span className="muted" style={{ fontSize: 12 }}>
                          {total} / {value} {total >= value ? '✓' : ''}
                        </span>
                      )}
                      {committees && me && !pr.done && (
                        <div className="row" style={{ gap: 4 }}>
                          <button disabled={myIdle <= 0 || myPending} onClick={() => act({ type: 'place', cardId: pr.cardId })}>
                            +
                          </button>
                          <button disabled={mine <= 0 && !myPending} onClick={() => act({ type: 'unplace', cardId: pr.cardId })}>
                            −
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
                {opp && (
                  <div className="col" style={{ gap: 4, alignItems: 'center' }}>
                    <CardView id={opp.card ? '' : ''} width={120}>
                      {Array.from({ length: opp.count }, (_, k) => (
                        <Figure key={k} color={playerColor(g.players, owner.id)} size={28} />
                      ))}
                    </CardView>
                    <span className="muted" style={{ fontSize: 12 }}>
                      opozičná aktivita{opp.card ? ` (${opp.card === 'kritika' ? 'kritika' : 'antikampaň'})` : ''}
                    </span>
                  </div>
                )}
                {!list.length && !opp && <span className="muted">Žiadne vyložené sľuby.</span>}
              </div>
            </div>
          );
        })}
    </>
  );
}

function OppPicker({ g, me, idle, act }: { g: PlayerView; me: PublicPlayer; idle: number; act: Act }) {
  const cur = g.gov!.opp[me.id];
  const [card, setCard] = useState<'kritika' | 'antikampan'>(cur?.card ?? 'kritika');
  const [count, setCount] = useState(cur?.count ?? 0);
  const max = idle + (cur?.count ?? 0);
  return (
    <div className="panel col">
      <h3>Opozičná aktivita (položená lícom dolu)</h3>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        {(['kritika', 'antikampan'] as const).map((c) => (
          <div key={c} className="selectable" onClick={() => setCard(c)} style={{ outline: card === c ? '3px solid #fff' : 'none', borderRadius: 10 }}>
            <Img src={`/ui/${c}.webp`} width={150} alt={c} />
          </div>
        ))}
        <div className="col">
          <span>Počet poslancov na aktivite (max {max}):</span>
          <div className="row">
            <button onClick={() => setCount((n) => Math.max(0, n - 1))}>−</button>
            <strong style={{ fontSize: 22, minWidth: 24, textAlign: 'center' }}>{count}</strong>
            <button onClick={() => setCount((n) => Math.min(max, n + 1))}>+</button>
          </div>
          <button className="primary" onClick={() => act({ type: 'setOpposition', card, count })}>
            Uložiť
          </button>
          {cur && (
            <span className="muted">
              Uložené: {cur.card === 'kritika' ? 'Konštruktívna kritika' : 'Antikampaň'}, {cur.count} poslancov
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function Briefing({ g, me, act }: { g: PlayerView; me: PublicPlayer | null; act: Act }) {
  const gov = g.gov!;
  const targets =
    me && gov.pendingRemovals.includes(me.id)
      ? Object.values(gov.promises).flatMap((pr) =>
          pr.done ? [] : Object.entries(pr.staff).filter(([t, n]) => t !== me.id && n > 0).map(([t]) => ({ cardId: pr.cardId, target: t })),
        )
      : [];
  const revealed = Object.entries(gov.revealed ?? {});
  return (
    <div className="panel col">
      <h3>Odhalené opozičné aktivity</h3>
      {!revealed.length && <span className="muted">Opozícia tento rok nehrala žiadnu aktivitu.</span>}
      <div className="row" style={{ alignItems: 'flex-start' }}>
        {revealed.map(([pid, o]) => (
          <div key={pid} className="col" style={{ alignItems: 'center' }}>
            <Img src={`/ui/${o.card}.webp`} width={130} alt={o.card} />
            <PlayerChip p={byId(g, pid)} players={g.players} me={g.me} />
            <span className="muted">{o.count} poslancov</span>
          </div>
        ))}
      </div>
      {targets.length > 0 && (
        <>
          <span>Odstráň 1 poslanca iného hráča z pripravovaného sľubu:</span>
          <div className="row">
            {targets.map((t) => (
              <button key={t.cardId + t.target} onClick={() => act({ type: 'criticize', ...t })}>
                {byId(g, t.target).name} · {CARD_BY_ID[t.cardId]?.name}
              </button>
            ))}
            <button onClick={() => act({ type: 'skipCriticize' })}>Neodstrániť</button>
          </div>
        </>
      )}
      {gov.pendingRemovals.length > 0 && !targets.length && (
        <span className="muted">Čakáme, kým kritici odstránia poslancov…</span>
      )}
    </div>
  );
}

function Caucus({ g, me, act }: { g: PlayerView; me: PublicPlayer | null; act: Act }) {
  const gov = g.gov!;
  const [order, setOrder] = useState(gov.agenda);
  useEffect(() => setOrder(gov.agenda), [gov.agenda]);
  const move = (i: number, d: number) =>
    setOrder((o) => {
      const a = o.slice();
      const j = i + d;
      if (j < 0 || j >= a.length) return a;
      [a[i], a[j]] = [a[j]!, a[i]!];
      return a;
    });
  return (
    <div className="panel col">
      <h3>Poradie hlasovania</h3>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        {order.map((id, i) => (
          <div key={id} className="col" style={{ alignItems: 'center' }}>
            <strong>{i + 1}.</strong>
            <CardView id={id} width={120} />
            <span className="muted" style={{ fontSize: 12 }}>
              {byId(g, gov.promises[id]!.owner).name}
            </span>
            {me?.premier && (
              <div className="row" style={{ gap: 4 }}>
                <button onClick={() => move(i, -1)}>←</button>
                <button onClick={() => move(i, 1)}>→</button>
              </div>
            )}
          </div>
        ))}
      </div>
      {me?.premier ? (
        <button className="primary" onClick={() => act({ type: 'order', cardIds: order })}>
          Potvrdiť poradie
        </button>
      ) : (
        <span className="muted">Poradie určuje premiér. Ešte môžete diskutovať o podpore v hlasovaní.</span>
      )}
    </div>
  );
}

function Voting({ g, me, act }: { g: PlayerView; me: PublicPlayer | null; act: Act }) {
  const gov = g.gov!;
  const id = gov.agenda[gov.voteIdx];
  if (!id) return null;
  const voted = me ? gov.voted.includes(me.id) || me.eliminated : true;
  const owner = byId(g, gov.promises[id]!.owner);
  return (
    <div className="panel col">
      <h3>
        Hlasovanie {gov.voteIdx + 1} / {gov.agenda.length}
      </h3>
      <div className="row" style={{ alignItems: 'flex-start', gap: 20 }}>
        <CardView id={id} width={180} />
        <div className="col">
          <span>
            Sľub hráča <PlayerChip p={owner} players={g.players} me={g.me} />
          </span>
          {!voted ? (
            <div className="row">
              <VoteCard yes onClick={() => act({ type: 'vote', yes: true })} />
              <VoteCard yes={false} onClick={() => act({ type: 'vote', yes: false })} />
            </div>
          ) : (
            <span className="muted">Hlas odovzdaný.</span>
          )}
          <span className="muted">
            Hlasovali: {gov.voted.map((v) => byId(g, v).name).join(', ') || '—'}
          </span>
        </div>
      </div>
    </div>
  );
}

function Ended({ g }: { g: PlayerView }) {
  const sorted = g.players.slice().sort((a, b) => b.points - a.points);
  return (
    <div className="panel col">
      <h3>Výsledné poradie</h3>
      {sorted.map((p, i) => (
        <div key={p.id} className="row" style={{ fontSize: 22 }}>
          {i + 1}. <PlayerChip p={p} players={g.players} me={g.me} /> <strong>{p.points} b.</strong>
          {g.winners.includes(p.id) && <span className="badge">VÍŤAZ</span>}
        </div>
      ))}
    </div>
  );
}
