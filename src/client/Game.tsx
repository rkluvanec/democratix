'use client';

import { useEffect, useMemo, useState } from 'react';
import { CARD_BY_ID } from '@/engine/cards';
import type { Action } from '@/engine/engine';
import { ORIENTATIONS, spectrum } from '@/engine/orientations';
import type { PlayerView, PublicPlayer } from '@/engine/view';
import { CardView, ComboBadge, DIR_COLOR, Figure, PlayerChip, playerColor } from './ui';

type Act = (a: Action) => Promise<void>;

interface Props {
  g: PlayerView;
  act: Act;
  clockOffset: number;
}

const PHASE_NAME: Record<string, string> = {
  setup: 'Príprava',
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

export function Game({ g, act, clockOffset }: Props) {
  const me = g.players.find((p) => p.id === g.me) ?? null;
  const secs = useCountdown(g.deadline, clockOffset);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 300px', gap: 12, padding: 12 }}>
      <div className="col" style={{ gap: 12 }}>
        <div className="panel row" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>
            {PHASE_NAME[g.phase]}
            {g.phase === 'government' && g.gov ? ` · Rok ${g.gov.year} · ${STEP_NAME[g.gov.step]}` : ''}
          </h2>
          {secs !== null && <span style={{ fontSize: 24, fontVariantNumeric: 'tabular-nums' }}>⏱ {secs}s</span>}
        </div>
        {g.phase === 'setup' && <Setup g={g} me={me} act={act} />}
        {g.phase === 'campaign' && <Campaign g={g} me={me} act={act} />}
        {g.phase === 'coalition' && <Coalition g={g} me={me} act={act} />}
        {g.phase === 'government' && <Government g={g} me={me} act={act} />}
        {g.phase === 'ended' && <Ended g={g} />}
      </div>
      <div className="col" style={{ gap: 12 }}>
        <Players g={g} />
        <Log g={g} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

function Players({ g }: { g: PlayerView }) {
  return (
    <div className="panel col">
      <h3>Hráči</h3>
      {g.players.map((p) => (
        <div key={p.id} className="col" style={{ gap: 2, borderBottom: '1px solid var(--line)', paddingBottom: 6 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <PlayerChip p={p} players={g.players} me={g.me} />
            <strong>{p.points} b.</strong>
          </div>
          <div className="row" style={{ gap: 4 }}>
            <ComboBadge combo={p.combo} />
            {p.premier && <span title="Premiér">👑</span>}
            {p.role && <span className="muted">{p.role === 'coalition' ? 'koalícia' : 'opozícia'}</span>}
          </div>
          <div className="muted" style={{ fontSize: 12 }}>
            {[ORIENTATIONS[p.econ].name, ORIENTATIONS[p.social].name, p.extra && ORIENTATIONS[p.extra].name]
              .filter(Boolean)
              .join(' · ')}
            {g.phase === 'campaign'
              ? ` · ruka ${p.handCount} · balíček ${p.deckCount} · figúrky ${p.supply}`
              : ` · poslanci ${p.seats}`}
          </div>
        </div>
      ))}
    </div>
  );
}

function Log({ g }: { g: PlayerView }) {
  return (
    <div className="panel col" style={{ maxHeight: 360, overflow: 'auto', fontSize: 12 }}>
      <h3>Priebeh</h3>
      {g.log
        .slice()
        .reverse()
        .map((l, i) => (
          <div key={i} className="muted">
            {l.msg}
          </div>
        ))}
    </div>
  );
}

// ---------------------------------------------------------------------------

function Setup({ g, me, act }: { g: PlayerView; me: PublicPlayer | null; act: Act }) {
  if (!me || me.extraOptions.length === 0) return <div className="panel">Čakáme na ostatných hráčov…</div>;
  return (
    <div className="panel col">
      <p>Hrá sa v troch. Vyber si tretiu orientáciu (a jej balíček kariet):</p>
      <div className="row">
        {me.extraOptions.map((o) => (
          <button key={o} onClick={() => act({ type: 'chooseExtra', orientation: o })}>
            {ORIENTATIONS[o].name}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

function Board({
  g,
  highlight,
  selected,
  onCell,
}: {
  g: PlayerView;
  highlight?: Set<number>;
  selected?: number[];
  onCell?: (i: number) => void;
}) {
  const cellColor = (i: number) => {
    const r = Math.floor(i / 5);
    const c = i % 5;
    const econ = c < 2 ? DIR_COLOR.L : c > 2 ? DIR_COLOR.R : DIR_COLOR.CE;
    const social = r < 2 ? DIR_COLOR.K : r > 2 ? DIR_COLOR.P : DIR_COLOR.US;
    return `linear-gradient(135deg, ${social} 50%, ${econ} 50%)`;
  };
  return (
    <div className="col" style={{ alignItems: 'center', gap: 4 }}>
      <span className="muted" style={{ fontSize: 12 }}>Konzervatívny smer</span>
      <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
        <span className="muted" style={{ fontSize: 12, writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
          Ľavicový smer
        </span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 56px)', gap: 4 }}>
          {g.board.map((owner, i) => {
            const hl = highlight?.has(i);
            const sel = selected?.includes(i);
            return (
              <div
                key={i}
                onClick={hl && onCell ? () => onCell(i) : undefined}
                style={{
                  width: 56,
                  height: 56,
                  background: i === 12 ? '#ddd' : cellColor(i),
                  borderRadius: 4,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  outline: sel ? '3px solid #fff' : hl ? '2px dashed #fff' : 'none',
                  cursor: hl && onCell ? 'pointer' : 'default',
                  opacity: highlight && !hl ? 0.55 : 1,
                }}
              >
                {owner && <Figure color={playerColor(g.players, owner)} size={34} />}
              </div>
            );
          })}
        </div>
        <span className="muted" style={{ fontSize: 12, writingMode: 'vertical-rl' }}>
          Pravicový smer
        </span>
      </div>
      <span className="muted" style={{ fontSize: 12 }}>Progresívny smer</span>
    </div>
  );
}

function Campaign({ g, me, act }: { g: PlayerView; me: PublicPlayer | null; act: Act }) {
  const cs = g.campaign!;
  const current = g.players[cs.current]!;
  const myTurn = me?.id === current.id;
  const [cardId, setCardId] = useState<string | null>(null);
  const [cells, setCells] = useState<number[]>([]);
  useEffect(() => {
    setCardId(null);
    setCells([]);
  }, [cs.current, g.log.length]);

  const spec = useMemo(() => (me ? spectrum(me.combo) : []), [me]);
  const card = cardId ? CARD_BY_ID[cardId] : null;
  const needsCells = card?.effects.some((e) => e.op === 'gainVoters' || e.op === 'convince');

  let highlight: Set<number> | undefined;
  if (myTurn && me && (cs.pendingAutoVoter || card)) {
    const convince = card?.effects.some((e) => e.op === 'convince');
    const gain = cs.pendingAutoVoter || card?.effects.some((e) => e.op === 'gainVoters');
    highlight = new Set(
      spec.filter((c) => (gain && g.board[c] === null) || (convince && g.board[c] && g.board[c] !== me.id)),
    );
  }

  return (
    <>
      <div className="panel row" style={{ justifyContent: 'space-between' }}>
        <span>
          Na ťahu: <PlayerChip p={current} players={g.players} me={g.me} />
          {cs.dir === -1 && <span className="muted"> (opačné poradie)</span>}
        </span>
        <span className="muted">Voliči na pláne: {g.board.filter(Boolean).length} / 15</span>
      </div>
      <div className="panel">
        <Board
          g={g}
          highlight={highlight}
          selected={cells}
          onCell={(i) => {
            if (cs.pendingAutoVoter) return void act({ type: 'autoVoter', cell: i });
            setCells((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]));
          }}
        />
        {myTurn && cs.pendingAutoVoter && <p>Všetky sľuby sú zahraté – vyber políčko pre svojho voliča.</p>}
      </div>
      {me && (
        <div className="panel col">
          <h3>Tvoja ruka</h3>
          <div className="row" style={{ alignItems: 'flex-start' }}>
            {(me.hand ?? []).map((id) => (
              <CardView key={id} id={id} selected={id === cardId} onClick={myTurn ? () => setCardId(id) : undefined} />
            ))}
          </div>
          {myTurn && card && (
            <div className="row">
              {needsCells && <span className="muted">Vyber políčka na pláne ({cells.length} vybraných).</span>}
              <button className="primary" onClick={() => act({ type: 'play', cardId: card.id, cells })}>
                Zahrať {card.name}
              </button>
              <button onClick={() => act({ type: 'discard', cardId: card.id })}>Odhodiť</button>
            </div>
          )}
          {me.promises.length > 0 && (
            <>
              <h3>Vyložené sľuby</h3>
              <div className="row">
                {me.promises.map((id) => (
                  <CardView key={id} id={id} small />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------

function Coalition({ g, me, act }: { g: PlayerView; me: PublicPlayer | null; act: Act }) {
  const cs = g.coalition!;
  const proposer = g.players.find((p) => p.id === cs.order[cs.idx])!;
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
  const byId = (id: string) => g.players.find((p) => p.id === id)!;

  return (
    <>
      <div className="panel col">
        <h3>Výsledky volieb (väčšina: {need} poslancov)</h3>
        {cs.order.map((id, i) => {
          const p = byId(id);
          return (
            <div key={id} className="row">
              <span style={{ width: 20 }}>{i + 1}.</span>
              <PlayerChip p={p} players={g.players} me={g.me} />
              <span className="row" style={{ gap: 0 }}>
                {Array.from({ length: p.seats }, (_, k) => (
                  <Figure key={k} color={playerColor(g.players, p.id)} />
                ))}
              </span>
              <span className="muted">{p.seats} poslancov</span>
            </div>
          );
        })}
        <span className="muted">
          Kolo návrhov {Math.min(cs.round, 2)} / 2 · navrhuje: {proposer.name}
        </span>
      </div>
      {pr ? (
        <div className="panel col">
          <p>
            <strong>{byId(pr.by).name}</strong> navrhuje koalíciu: {pr.members.map((m) => byId(m).name).join(' + ')} ·
            premiér <strong>{byId(pr.premier).name}</strong>
          </p>
          <div className="row">
            {pr.members.map((m) => (
              <span key={m} className="muted">
                {byId(m).name}: {m in pr.votes ? (pr.votes[m] ? '✅' : '❌') : '…'}
              </span>
            ))}
          </div>
          {me && pr.members.includes(me.id) && !(me.id in pr.votes) && (
            <div className="row">
              <button className="ok" onClick={() => act({ type: 'voteProposal', accept: true })}>
                Súhlasím
              </button>
              <button className="danger" onClick={() => act({ type: 'voteProposal', accept: false })}>
                Nesúhlasím
              </button>
            </div>
          )}
        </div>
      ) : me && proposer.id === me.id ? (
        <div className="panel col">
          <h3>Navrhni koalíciu a premiéra</h3>
          {cs.order.map((id) => {
            const p = byId(id);
            return (
              <label key={id} className="row">
                <input
                  type="checkbox"
                  checked={members.includes(id)}
                  disabled={id === me.id}
                  onChange={(e) =>
                    setMembers((cur) => (e.target.checked ? [...cur, id] : cur.filter((x) => x !== id)))
                  }
                />
                {p.name} ({p.seats})
                <input type="radio" name="premier" checked={premier === id} disabled={!members.includes(id)} onChange={() => setPremier(id)} />
                <span className="muted">premiér</span>
              </label>
            );
          })}
          <div className="row">
            <button
              className="primary"
              disabled={seats < need || !members.includes(premier)}
              onClick={() => act({ type: 'propose', members, premier })}
            >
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

// ---------------------------------------------------------------------------

function Government({ g, me, act }: { g: PlayerView; me: PublicPlayer | null; act: Act }) {
  const gov = g.gov!;
  const byId = (id: string) => g.players.find((p) => p.id === id)!;
  const promises = Object.values(gov.promises);
  const placedCount = (pid: string) =>
    promises.reduce((a, pr) => a + (pr.staff[pid] ?? 0), 0) +
    (gov.opp[pid]?.count ?? 0) +
    gov.requests.filter((r) => r.from === pid).length;
  const myIdle = me ? me.seats - placedCount(me.id) : 0;
  const committees = gov.step === 'committees';

  return (
    <>
      {me && (
        <div className="panel row" style={{ justifyContent: 'space-between' }}>
          <span>
            Tvoji poslanci: {me.seats} · nečinní: <strong>{myIdle}</strong>
          </span>
          {committees && (
            <button
              className={gov.ready.includes(me.id) ? '' : 'primary'}
              onClick={() => act({ type: 'ready', ready: !gov.ready.includes(me.id) })}
            >
              {gov.ready.includes(me.id) ? 'Zrušiť pripravenosť' : 'Hotovo'}
            </button>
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
                {byId(r.from).name} chce dať poslanca na {CARD_BY_ID[r.cardId]?.name}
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
          if (!list.length) return null;
          return (
            <div key={owner.id} className="panel col">
              <div className="row">
                <PlayerChip p={owner} players={g.players} me={g.me} />
                {gov.opp[owner.id] && (
                  <span className="muted">
                    · opozičná karta lícom dolu{gov.opp[owner.id]!.card ? ` (${gov.opp[owner.id]!.card})` : ''}:{' '}
                    {gov.opp[owner.id]!.count} poslancov
                  </span>
                )}
              </div>
              <div className="row" style={{ alignItems: 'flex-start' }}>
                {list.map((pr) => {
                  const total = Object.values(pr.staff).reduce((a, b) => a + b, 0);
                  const pending = gov.requests.filter((r) => r.cardId === pr.cardId);
                  const mine = me ? (pr.staff[me.id] ?? 0) : 0;
                  const myPending = me ? pending.some((r) => r.from === me.id) : false;
                  return (
                    <div key={pr.cardId} style={{ opacity: pr.done ? 0.4 : 1 }}>
                      <CardView id={pr.cardId} small>
                        <div className="row" style={{ padding: 4, gap: 0, minHeight: 24 }}>
                          {Object.entries(pr.staff).flatMap(([pid, n]) =>
                            Array.from({ length: n }, (_, k) => (
                              <Figure key={pid + k} color={playerColor(g.players, pid)} />
                            )),
                          )}
                          {pending.map((r) => (
                            <span key={r.id} style={{ opacity: 0.4 }}>
                              <Figure color={playerColor(g.players, r.from)} />
                            </span>
                          ))}
                        </div>
                        <div className="muted" style={{ padding: '0 6px 4px', fontSize: 10 }}>
                          {pr.done ? 'splnený' : `${total} / ${CARD_BY_ID[pr.cardId]?.value ?? 1}`}
                        </div>
                      </CardView>
                      {committees && me && !pr.done && (
                        <div className="row" style={{ gap: 4, marginTop: 4 }}>
                          <button
                            disabled={myIdle <= 0 || myPending}
                            onClick={() => act({ type: 'place', cardId: pr.cardId })}
                          >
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
      <h3>Opozičná aktivita (lícom dolu)</h3>
      <div className="row">
        <select value={card} onChange={(e) => setCard(e.target.value as 'kritika' | 'antikampan')}>
          <option value="kritika">Konštruktívna kritika</option>
          <option value="antikampan">Antikampaň</option>
        </select>
        <input type="number" min={0} max={max} value={count} onChange={(e) => setCount(Number(e.target.value))} style={{ width: 70 }} />
        <span className="muted">poslancov (max {max})</span>
        <button onClick={() => act({ type: 'setOpposition', card, count })}>Uložiť</button>
      </div>
    </div>
  );
}

function Briefing({ g, me, act }: { g: PlayerView; me: PublicPlayer | null; act: Act }) {
  const gov = g.gov!;
  const byId = (id: string) => g.players.find((p) => p.id === id)!;
  const targets =
    me && gov.pendingRemovals.includes(me.id)
      ? Object.values(gov.promises).flatMap((pr) =>
          pr.done
            ? []
            : Object.entries(pr.staff)
                .filter(([t, n]) => t !== me.id && n > 0)
                .map(([t]) => ({ cardId: pr.cardId, target: t })),
        )
      : [];
  return (
    <div className="panel col">
      <h3>Odhalené opozičné aktivity</h3>
      {Object.entries(gov.revealed ?? {}).map(([pid, o]) => (
        <div key={pid}>
          {byId(pid).name}: {o.card === 'kritika' ? 'Konštruktívna kritika' : 'Antikampaň'} ({o.count} poslancov)
        </div>
      ))}
      {targets.length > 0 && (
        <>
          <p>Odstráň 1 poslanca iného hráča zo sľubu:</p>
          <div className="row">
            {targets.map((t) => (
              <button key={t.cardId + t.target} onClick={() => act({ type: 'criticize', ...t })}>
                {byId(t.target).name} z {CARD_BY_ID[t.cardId]?.name}
              </button>
            ))}
            <button onClick={() => act({ type: 'skipCriticize' })}>Neodstrániť</button>
          </div>
        </>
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
      {order.map((id, i) => (
        <div key={id} className="row">
          <span>{i + 1}.</span> {CARD_BY_ID[id]?.name}
          {me?.premier && (
            <>
              <button onClick={() => move(i, -1)}>↑</button>
              <button onClick={() => move(i, 1)}>↓</button>
            </>
          )}
        </div>
      ))}
      {me?.premier ? (
        <button className="primary" onClick={() => act({ type: 'order', cardIds: order })}>
          Potvrdiť poradie
        </button>
      ) : (
        <span className="muted">Poradie určuje premiér. Môžete diskutovať o podpore.</span>
      )}
    </div>
  );
}

function Voting({ g, me, act }: { g: PlayerView; me: PublicPlayer | null; act: Act }) {
  const gov = g.gov!;
  const id = gov.agenda[gov.voteIdx];
  if (!id) return null;
  const voted = me ? gov.voted.includes(me.id) : true;
  return (
    <div className="panel col">
      <h3>
        Hlasovanie {gov.voteIdx + 1} / {gov.agenda.length}
      </h3>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <CardView id={id} />
        <div className="col">
          <span className="muted">Hráči sa už nemôžu rozprávať o hre.</span>
          {!voted && (
            <div className="row">
              <button className="ok" style={{ fontSize: 20 }} onClick={() => act({ type: 'vote', yes: true })}>
                ÁNO
              </button>
              <button className="danger" style={{ fontSize: 20 }} onClick={() => act({ type: 'vote', yes: false })}>
                NIE
              </button>
            </div>
          )}
          <span className="muted">
            Hlasovali: {gov.voted.map((v) => g.players.find((p) => p.id === v)?.name).join(', ') || '—'}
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
        <div key={p.id} className="row" style={{ fontSize: 18 }}>
          {i + 1}. <PlayerChip p={p} players={g.players} me={g.me} /> {p.points} b.
          {g.winners.includes(p.id) && ' 🏆'}
        </div>
      ))}
    </div>
  );
}
