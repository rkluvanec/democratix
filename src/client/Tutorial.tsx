'use client';

import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Action } from '@/engine/engine';
import { viewFor, type PlayerView } from '@/engine/view';
import {
  CHAPTERS,
  ME,
  PLAYERS,
  STEPS,
  act as actInStep,
  back,
  choose,
  finishStep,
  flush,
  hint,
  isDone,
  jump,
  move,
  next,
  openTurn,
  passTurn,
  startRun,
  stepOf,
  textOf,
  waitsForClock,
  watchTurn,
  type Figure as StepFigure,
  type Run,
} from '@/tutorial/scenario';
import type { Text } from '@/i18n/text';
import { errorText, type BotLevel } from './api';
import { Game } from './Game';
import { Pic } from './Face';
import { useT } from './lang';
import { GuideContext, tie, usePhone, type Guide } from './shared';
import { CardView, goalImage } from './ui';

/** Any fixed moment: the model game has no clock, and the server renders the same first screen. */
const START = 1_000_000;
/** Rivals: a moment to see whose turn it is, then time to read what each move means. */
const LEAD_MS = 1500;
const MOVE_MS = 2200;
const BOTS: Record<string, BotLevel> = { b: 'easy', c: 'easy', d: 'easy' };
const NO_CHAT: [] = [];

interface State {
  run: Run;
  /** Last two years: the player decides alone, only with advice. */
  free: boolean;
  error: Text | null;
}

/** Goes on; what the rivals do stays on the table until the player goes on. */
const advance = (r: Run): Run => {
  const n = next(r);
  const st = stepOf(n);
  return st.spot || st.slow ? n : flush(n, true);
};

export function Tutorial() {
  const t = useT();
  const phone = usePhone();
  const [{ run, free, error }, set] = useState<State>(() => ({ run: startRun(START), free: false, error: null }));
  /** Phone: the sheet folded to one line, by hand in one step or by default in the free years. */
  const [folded, setFolded] = useState<{ at: string; yes: boolean } | null>(null);
  const { s } = run;
  const step = stepOf(run);
  /** A rival is on turn: the scripted moves of the step, or the easy bots in the free years. */
  const turn = free ? run.turn : null;
  const running = turn ? !turn.over : run.queue.length > 0;
  const ended = s.phase === 'ended';
  const acting = free ? !ended && !turn : !!step.allow && !running;

  useEffect(() => {
    if (!running) return;
    const fresh = turn ? !turn.lines.length : run.s === run.start;
    const t = setTimeout(() => set((x) => ({ ...x, run: x.run.turn ? watchTurn(x.run) : flush(x.run) })), fresh ? LEAD_MS : MOVE_MS);
    return () => clearTimeout(t);
  }, [run, running, turn]);

  const go = (r: Run, isFree = false) => set({ run: r, free: isFree, error: null });
  const act = useCallback(async (a: Action) => {
    set((x) => {
      try {
        const r = x.free ? openTurn(move(x.run, { by: ME, action: a })) : actInStep(x.run, a);
        if (typeof r === 'string' || 'k' in r) return { ...x, error: r };
        return { ...x, error: null, run: !x.free && isDone(r) ? advance(r) : r };
      } catch (e) {
        return { ...x, error: errorText(e) };
      }
    });
  }, []);

  // The name of the player's party is in the model game itself (players and log); here it changes to the player's language.
  const g = useMemo(() => {
    const own = PLAYERS[0].name;
    return t(own) === own ? viewFor(s, ME) : (JSON.parse(JSON.stringify(viewFor(s, ME)).replaceAll(own, t(own))) as PlayerView);
  }, [s, t]);
  const probe = useProbe(ended ? undefined : free ? turn?.target : step.target, run);
  const coach = useRef<HTMLElement>(null);
  const overlay = phone && !free && !step.phone && (s.phase === 'campaign' || s.gov?.step === 'committees');
  const side = overlay && probe.rect && probe.middle > 0.5 ? 'top' : 'bottom';
  const room = useCoachRoom(coach, phone, side);
  const place = free ? 'free' : step.id;
  const fold = phone && !turn && (folded?.at === place ? folded.yes : free && !ended && s.gov?.step !== 'result');

  const spot = !free && step.spot && !running ? (s.campaign?.plays?.at(-1) ?? null) : null;
  const text = turn ? { title: turn.title, lines: turn.lines, body: turn.lines.length ? [] : [t('Sleduj zvýraznený riadok.')] } : free ? { ...hint(s), lines: [] } : textOf(run);
  const title = tie(t(text.title));
  const task = free ? undefined : step.task?.(s);
  const inChapter = STEPS.filter((x) => x.chapter === step.chapter);

  // A long turn of a rival on a small screen: the newest line stays in view.
  const words = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (text.lines.length) words.current?.scrollTo({ top: words.current.scrollHeight });
  }, [text.lines.length]);

  const buttons = ended ? (
    <>
      <button onClick={() => go(startRun(START))}>{t('Znova')}</button>
      <Link className="button primary" href="/">
        {t('Založiť hru')}
      </Link>
    </>
  ) : free ? (
    <>
      <button onClick={() => go(back(run))}>{t('Zmeniť rolu')}</button>
      {(turn || waitsForClock(s)) && (
        <button className="primary" onClick={() => go(turn ? passTurn(run) : openTurn(move(run, { clock: true })), true)}>
          {t('Ďalej')}
        </button>
      )}
    </>
  ) : (
    <>
      <button disabled={!run.past.length} onClick={() => go(back(run))}>
        {t('Späť')}
      </button>
      {step.choices ? null : task && !running ? (
        <button onClick={() => go(advance(finishStep(run)))}>{t('Urob to za mňa')}</button>
      ) : (
        <button className="primary" onClick={() => go(running ? flush(run, true) : advance(run))}>
          {t('Ďalej')}
        </button>
      )}
    </>
  );

  const chapter = (
    <select
      aria-label={t('Kapitola')}
      value={step.chapter}
      onChange={(e) => {
        const k = Number(e.target.value);
        go(jump(START, (st) => st.chapter === k));
      }}
    >
      {CHAPTERS.map((c, i) => (
        <option key={c} value={i}>
          {i + 1}. {t(c)}
        </option>
      ))}
    </select>
  );
  const body = (
    <div ref={words} className="coach-body" key={free ? title : step.id} aria-live="polite">
      {phone && spot && <CardView id={spot.cardId} width={64} />}
      {!phone && <h3>{title}</h3>}
      {text.lines.map((line, i) => (
        <p key={`m${i}`} className="coach-move">
          {tie(t(line))}
        </p>
      ))}
      {text.body.map((line, i) => (
        <p key={i}>{tie(t(line))}</p>
      ))}
      {step.choices && !free && (
        <div className="col">
          {step.choices.map((c) => (
            <button key={c.pick} onClick={() => go(choose(run, c.pick), true)}>
              {t(c.label)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
  const notes = (
    <>
      {task && !running && <div className="coach-task">{tie(t(task))}</div>}
      {error && (
        <div className="coach-error" role="alert">
          {tie(t(error))}
        </div>
      )}
    </>
  );
  const bar = (
    <div className="coach-bar" aria-hidden="true">
      <span style={{ width: `${(ended ? 1 : run.i / STEPS.length) * 100}%` }} />
    </div>
  );

  const panel = phone ? (
    <section ref={coach} className={`panel coach sheet ${side}${probe.picking ? ' tight' : ''}`} aria-label={t('Sprievodca tutoriálom')}>
      {bar}
      <div className="coach-head">
        <h3>{title}</h3>
        {fold && free && waitsForClock(s) && buttons}
        {!turn && (
          <button className="small" aria-expanded={!fold} onClick={() => setFolded({ at: place, yes: !fold })}>
            {fold ? t('Rada') : t('Skryť')}
          </button>
        )}
        <Link href="/" className="button small" aria-label={t('Ukončiť tutoriál')}>
          ✕
        </Link>
      </div>
      {!fold && body}
      {notes}
      {!fold && (
        <div className="coach-foot">
          {chapter}
          {buttons}
        </div>
      )}
    </section>
  ) : (
    <section ref={coach} className="panel coach" aria-label={t('Sprievodca tutoriálom')}>
      <div className="coach-head">
        {chapter}
        <span className="muted nowrap">{inChapter.length > 1 ? `${inChapter.indexOf(step) + 1}/${inChapter.length}` : ''}</span>
        <Link href="/" className="button small">
          {t('Ukončiť')}
        </Link>
      </div>
      {bar}
      {body}
      {notes}
      <div className="coach-foot">{buttons}</div>
    </section>
  );

  const guide: Guide = {
    panel,
    reveal: (!free && step.reveal) || 0,
    acting,
    dialogs: free ? !turn : !running && !!step.dialogs,
    card: free ? undefined : step.card,
    cells: free ? undefined : step.cells?.(s),
    spot: phone ? null : spot,
  };

  return (
    <div
      className={`tut${acting ? '' : ' reading'}${phone && !overlay ? ' split' : ''}${step.phone === 'names' && !free ? ' names' : ''}`}
      data-step={free ? undefined : step.id}
      style={room}
    >
      <GuideContext.Provider value={guide}>
        <Game g={g} act={act} clockOffset={0} chat={NO_CHAT} bots={BOTS} sendChat={null} />
      </GuideContext.Provider>
      {phone && panel}
      {!free && step.figure && !running && <FigureView figure={step.figure} combo={g.players[0]!.combo} />}
      {probe.rect && !probe.picking && !(step.figure && !free) && (
        <div className={`tut-ring${acting ? ' act' : ''}`} style={probe.rect} aria-hidden="true" />
      )}
      <div className="tut-rotate">
        <h2>{t('Otoč telefón na výšku')}</h2>
        <span className="muted">{t('Na šírku sa sprievodca a herný stôl vedľa seba nezmestia.')}</span>
      </div>
    </div>
  );
}

/** Position of the highlighted part of the table; `picking` = cells on the board wait for a click. */
function useProbe(selector: string | undefined, run: Run) {
  const [state, setState] = useState<{ rect: React.CSSProperties | null; middle: number; picking: boolean }>({ rect: null, middle: 0, picking: false });
  useEffect(() => {
    const look = () => {
      const found = (selector?.split(' | ') ?? [])
        .map((q) => [...document.querySelectorAll(q)].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0))
        .find((list) => list.length > 0);
      const box = found && {
        left: Math.min(...found.map((r) => r.left)),
        top: Math.min(...found.map((r) => r.top)),
        right: Math.max(...found.map((r) => r.right)),
        bottom: Math.max(...found.map((r) => r.bottom)),
      };
      const rect = box
        ? { left: Math.round(box.left) - 4, top: Math.round(box.top) - 4, width: Math.round(box.right - box.left) + 8, height: Math.round(box.bottom - box.top) + 8 }
        : null;
      const picking = !!document.querySelector('.tut .cell.pick');
      const middle = box ? (box.top + box.bottom) / 2 / window.innerHeight : 0;
      setState((x) => (JSON.stringify(x) === JSON.stringify({ rect, middle, picking }) ? x : { rect, middle, picking }));
    };
    look();
    const id = setInterval(look, 150);
    return () => clearInterval(id);
  }, [selector, run]);
  // Small windows, where the page scrolls: bring the part in view.
  useEffect(() => {
    if (!selector || document.documentElement.scrollHeight <= window.innerHeight + 1) return;
    const el = selector.split(' | ').flatMap((q) => [...document.querySelectorAll(q)]).find((e) => e.getClientRects().length > 0);
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [selector]);
  return state;
}

/** Room taken by the coach: dialogs and figures stay beside it. */
function useCoachRoom(ref: React.RefObject<HTMLElement | null>, phone: boolean, side: 'top' | 'bottom'): React.CSSProperties {
  const [size, setSize] = useState({ w: 0, h: 0 });
  // After every render: the panel moves to another place in the tree when the phase changes.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      const w = Math.round(window.innerWidth - r.left);
      const h = Math.round(r.height);
      setSize((x) => (x.w === w && x.h === h ? x : { w, h }));
    };
    read();
    const o = new ResizeObserver(read);
    o.observe(el);
    window.addEventListener('resize', read);
    return () => {
      o.disconnect();
      window.removeEventListener('resize', read);
    };
  });
  return {
    '--coach-t': phone && side === 'top' ? `${size.h + 8}px` : '0px',
    '--coach-b': phone && side === 'bottom' ? `${size.h + 8}px` : '0px',
    '--coach-r': phone ? '0px' : `${size.w}px`,
  } as React.CSSProperties;
}

// ---------------------------------------------------------------------------
// Figures: things that the table itself does not show
// ---------------------------------------------------------------------------

/** Parts of the goal card, in per cent of the picture. */
const GOAL_PARTS = {
  seats: { left: 0.6, top: 0.8, width: 26, height: 48 },
  own: { left: 28, top: 16.4, width: 71.6, height: 17.8 },
  gain: { left: 30.5, top: 35.3, width: 69.1, height: 17.8 },
  lose: { left: 33, top: 54.2, width: 66.6, height: 17.8 },
  spectrum: { left: 0.6, top: 51, width: 30.6, height: 48.4 },
} as const;

const OUTCOMES: { cards: ('kritika' | 'antikampan')[]; more?: boolean; text: string[] }[] = [
  { cards: ['kritika'], text: ['Jediná Kritika: bez bodov.', 'Odstráni 1 poslanca zo sľubu.'] },
  { cards: ['kritika', 'kritika'], text: ['Všetci hrajú Kritiku: každý má bod za svojho poslanca na karte.', 'Každý odstráni 1 poslanca.'] },
  { cards: ['antikampan'], text: ['Jediná Antikampaň: bod za každého svojho poslanca na karte.'] },
  { cards: ['antikampan', 'kritika'], text: ['Antikampaň berie body za poslancov na všetkých kartách.', 'Kritika je bez bodov, iba odstráni 1 poslanca.'] },
  { cards: ['antikampan', 'antikampan'], text: ['Antikampane sa navzájom zrušia: bez bodov.'] },
  { cards: ['antikampan', 'antikampan', 'kritika'], text: ['Každá Antikampaň má body iba za poslancov na Kritike.', 'Kritika je bez bodov, iba odstráni 1 poslanca.'] },
];

const ACTIVITIES: { title: string; cards: [string, string][] }[] = [
  {
    title: 'Voliči',
    cards: [
      ['centristi-1', 'Presvedč 1 cudzieho voliča'],
      ['individualisti-2', 'Presvedč 2 cudzích voličov'],
      ['humanisti-5', 'Odstráň z plánika 1 voliča'],
      ['futuristi-5', 'Silnejší súper odstráni 2 svojich voličov'],
    ],
  },
  {
    title: 'Obmedzenie súpera',
    cards: [
      ['individualisti-4', 'V najbližšom ťahu nesmie hrať sľub'],
      ['kolektivisti-4', 'V najbližšom ťahu smie hrať iba sľub'],
      ['humanisti-4', 'Na konci ťahu si nepotiahne kartu'],
      ['teokrati-4', 'Príde o 1 kartu z ruky'],
    ],
  },
  {
    title: 'Tvoje karty',
    cards: [
      ['individualisti-3', 'Potiahni si 2 karty'],
      ['humanisti-3', 'Nájdi si v balíčku ľubovoľnú kartu'],
      ['kapitalisti-3', 'Vráť si kartu z odhodených'],
      ['centristi-3', 'Pozri a zoraď 5 vrchných kariet balíčka'],
    ],
  },
  {
    title: 'Poradie a opakovanie',
    cards: [
      ['kapitalisti-5', 'Otoč poradie hry'],
      ['individualisti-5', 'Urči, kto je na ťahu po tebe'],
      ['futuristi-3', 'Zopakuj poslednú aktivitu vybraného hráča'],
    ],
  },
];

function FigureView({ figure, combo }: { figure: StepFigure; combo: Parameters<typeof goalImage>[0] }) {
  const t = useT();
  return (
    <div className="tut-fig">
      {figure.type === 'goal' && (
        <div className="fig-goal">
          <Pic src={goalImage(combo)} alt={t('Tvoja cieľová karta')} />
          {figure.mark && (
            <span className="fig-mark" style={Object.fromEntries(Object.entries(GOAL_PARTS[figure.mark]).map(([k, v]) => [k, `${v}%`]))} />
          )}
        </div>
      )}
      {figure.type === 'opposition' && (
        <div className="fig-opp">
          <CardView src="/ui/antikampan.webp" fill zoom={false} />
          <CardView src="/ui/kritika.webp" fill zoom={false} />
        </div>
      )}
      {figure.type === 'activities' && (
        <div className="fig-acts">
          {ACTIVITIES.map((a) => (
            <div key={a.title} className="panel">
              <h3>{t(a.title)}</h3>
              {a.cards.map(([id, text]) => (
                <div key={id} className="fig-act">
                  <CardView id={id} width={34} zoom={false} />
                  <span>{tie(t(text))}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
      {figure.type === 'outcomes' && (
        <div className="fig-out panel">
          {OUTCOMES.map((o) => (
            <div key={o.cards.join()} className="fig-out-row">
              <span className="fig-out-cards">
                {o.cards.map((c, i) => (
                  <CardView key={i} src={`/ui/${c}.webp`} width={44} zoom={false} />
                ))}
              </span>
              <span>
                {o.text.map((line) => (
                  <span key={line}>{tie(t(line))}</span>
                ))}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
