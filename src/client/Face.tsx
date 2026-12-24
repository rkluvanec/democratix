'use client';

// Pictures with printed text: cards, goal cards, vote cards, the helper card and the board.
// Slovak shows the original picture. Other languages show the same picture without text and write the text over it,
// at the places and in the type of the original (Merriweather; sizes below are pixels of the print-size card).

import { CARD_BY_ID, type CardDef } from '@/engine/cards';
import { ORIENTATIONS, comboName, type Combo, type Dir, type OrientationId } from '@/engine/orientations';
import { FACES, SK_FIXED, type FaceTexts } from '@/i18n/faces';
import { useLang, useT, type T } from './lang';
import { tie } from './shared';

type Size = [width: number, height: number];
const CARD: Size = [893, 1270];
const GOAL: Size = [1909, 1255];
const VOTE: Size = [689, 975];
const BOARD: Size = [2500, 2500];

const u = (n: number) => `calc(${n} * var(--u))`;
/** Decks whose lower panel is light, with black text. */
const LIGHT = new Set<OrientationId>(['kolektivisti', 'kapitalisti', 'teokrati', 'umierneni', 'futuristi']);

/** Lines of text with exact places: `y` is the baseline of the first line, `x` the centre (or the left edge). */
function Lines({ lines, x, y, size, pitch, weight = 400, left, color, shadow, italic, caps }: {
  lines: string[];
  x: number;
  y: number;
  size: number;
  /** Distance of baselines. */
  pitch?: number;
  weight?: number;
  /** `x` is the left edge instead of the centre. */
  left?: boolean;
  color?: string;
  shadow?: boolean;
  italic?: boolean;
  caps?: boolean;
}) {
  const height = pitch ?? size * 1.2;
  // Merriweather: ascent 0.984 and descent 0.273 of the size.
  const top = y - (height - 1.257 * size) / 2 - 0.984 * size;
  return (
    <span
      className={`ft${shadow ? ' ft-shadow' : ''}${italic ? ' ft-i' : ''}`}
      style={{
        left: u(left ? x : x - 1000),
        width: u(2000),
        top: u(top),
        fontSize: u(size),
        lineHeight: u(height),
        fontWeight: weight,
        textAlign: left ? 'left' : 'center',
        textTransform: caps ? 'uppercase' : undefined,
        color,
      }}
    >
      {lines.map((l) => (
        <span key={l}>{l}</span>
      ))}
    </span>
  );
}

/** Wrapped text centred vertically around `y`. */
function Block({ x, y, width, height, size, line = 1.2, gap = 0, weight = 400, left, full, color, italic, children }: {
  x: number;
  y: number;
  width: number;
  height: number;
  size: number;
  line?: number;
  /** Extra space between paragraphs. */
  gap?: number;
  weight?: number;
  left?: boolean;
  /** Fill the lines instead of making them equally long. */
  full?: boolean;
  color?: string;
  italic?: boolean;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`fb${italic ? ' ft-i' : ''}`}
      style={{
        left: u(left ? x : x - width / 2),
        top: u(y - height / 2),
        width: u(width),
        height: u(height),
        gap: u(gap),
        fontSize: u(size),
        lineHeight: line,
        fontWeight: weight,
        textAlign: left ? 'left' : 'center',
        textWrap: full ? 'pretty' : undefined,
        color,
      }}
    >
      {children}
    </span>
  );
}

/** <b>, <i>, <y> and <r> in a text of a card. */
function Marked({ text }: { text: string }) {
  return tie(text).split(/(<[biyr]>.*?<\/[biyr]>)/).map((part, i) => {
    const m = /^<([biyr])>(.*)<\/\1>$/.exec(part);
    return m ? (
      <span key={i} className={`fm-${m[1]}`}>
        {m[2]}
      </span>
    ) : (
      part
    );
  });
}

function Title({ kind, title }: { kind: 'activity' | 'promise'; title: string }) {
  const lines = title.split('|');
  if (kind === 'activity') return <Lines lines={lines} x={447} y={103.2} size={84} pitch={100.6} weight={900} color="#fff" shadow caps />;
  const small = lines.length > 2;
  return (
    <Lines lines={lines} x={553} y={small ? 69.7 : 106.5} size={small ? 64 : 70.6} pitch={small ? 76.7 : 84.75} weight={900} color="#fff" shadow caps />
  );
}

function PlayingCard({ c, f, t }: { c: CardDef; f: Pick<FaceTexts, 'titles' | 'activity' | 'promise'>; t: T }) {
  const light = LIGHT.has(c.deck);
  const label = c.kind === 'promise' ? f.promise : f.activity;
  const pill = { weight: 700, color: light ? '#000' : '#fff', caps: true };
  return (
    <>
      <Title kind={c.kind} title={f.titles[c.id] ?? t(c.name)} />
      {label.length > 9 ? <Lines lines={[label]} x={249.5} y={873.5} size={42} {...pill} /> : <Lines lines={[label]} x={249.5} y={877.5} size={53} {...pill} />}
      <Block x={447} y={1079.7} width={850} height={340} size={61.4} gap={13.4} color={light ? '#000' : '#fff'}>
        {tie(t(c.text))
          .split(/(?<=\.)\s+/)
          .map((s) => (
            <span key={s}>{s}</span>
          ))}
      </Block>
    </>
  );
}

const AXIS: Record<Dir, string> = {
  L: 'Ľavicová ekonomická orientácia',
  CE: 'Stredová ekonomická orientácia',
  R: 'Pravicová ekonomická orientácia',
  K: 'Konzervatívna spoločenská orientácia',
  US: 'Stredová spoločenská orientácia',
  P: 'Progresívna spoločenská orientácia',
};

function PartyCard({ id, t }: { id: OrientationId; t: T }) {
  const o = ORIENTATIONS[id];
  const color = LIGHT.has(id) ? '#000' : '#fff';
  return (
    <>
      <Lines lines={[t(o.name)]} x={447} y={1003.4} size={t(o.name).length > 14 ? 84 : 92} weight={900} color={color} shadow caps />
      <Lines lines={[t(AXIS[o.dir])]} x={447} y={1071} size={34.75} weight={300} color={color} />
      <Block x={447} y={1181} width={872} height={150} size={37.25} weight={500} italic color={color}>
        <span>{t(o.motto)}</span>
      </Block>
    </>
  );
}

function OppositionCard({ card, f }: { card: 'kritika' | 'antikampan'; f: FaceTexts['opposition'] }) {
  return (
    <>
      <Title kind="activity" title={f[card].title} />
      <Lines lines={f.label.split('|')} x={249.5} y={857} size={42} pitch={50.5} weight={700} color="#fff" caps />
      <Block x={447} y={1107} width={840} height={310} size={40} gap={14} full color="#fff">
        {f[card].text.split('|').map((s) => (
          <span key={s}>
            <Marked text={s} />
          </span>
        ))}
      </Block>
    </>
  );
}

function HelperCard({ f }: { f: FaceTexts['helper'] }) {
  return (
    <>
      <Lines lines={f.title.split('|')} x={447} y={102.5} size={84} pitch={100.6} weight={900} color="#fff" shadow caps />
      <Block x={447} y={737} width={760} height={1000} size={53} gap={60} color="#fff">
        {f.text.map((part) => (
          <span key={part[0]}>
            {part.map((s) => (
              <span key={s} className="fb-line">
                <Marked text={s} />
              </span>
            ))}
          </span>
        ))}
      </Block>
    </>
  );
}

function GoalCard({ combo, f, t }: { combo: string; f: FaceTexts; t: T }) {
  const g = f.goal;
  const [econ, social] = combo.split('-') as [Dir, Dir];
  const title = comboName({ econ, social } as Combo);
  const opposite: Partial<Record<Dir, Dir>> = { L: 'R', R: 'L', K: 'P', P: 'K' };
  const mine = [econ, social].filter((d) => opposite[d]);
  const dirs = (list: Dir[]) => list.map((d) => g.dirs[d].replace('-', '-\u2060')).join(g.or);
  const who = f.people[combo]!;
  const rules = [g.own, g.gain.replace('{dirs}', dirs(mine)), g.lose.replace('{dirs}', dirs(mine.map((d) => opposite[d]!)))];
  const axis = { size: 41.5, color: '#fff' };
  return (
    <>
      <Lines lines={[t(title)]} x={1248} y={123.5} size={89} weight={900} color="#fff" shadow caps />
      <Block x={243} y={446} width={460} height={260} size={41.8} weight={600} color="#fff">
        <span>{g.seats}</span>
      </Block>
      {rules.map((r, i) => (
        <Block key={r} x={892} y={317 + i * 237} width={980} height={190} size={41.8} weight={600} left full color="#fff">
          <span>{r}</span>
        </Block>
      ))}
      <Lines lines={[g.axes.K]} x={293} y={704} {...axis} />
      <Lines lines={[g.axes.P]} x={293} y={1225.5} {...axis} />
      <span className="fr" style={{ left: u(36), top: u(951), transform: 'rotate(-90deg)' }}>
        <Lines lines={[g.axes.L]} x={0} y={14} {...axis} />
      </span>
      <span className="fr" style={{ left: u(550), top: u(951), transform: 'rotate(90deg)' }}>
        <Lines lines={[g.axes.R]} x={0} y={14} {...axis} />
      </span>
      <Block x={1017} y={1084} width={862} height={320} size={27} line={1.28} left full color="#000">
        <span style={{ fontSize: u(54), fontWeight: 700, lineHeight: 1.2 }}>{who.name}</span>
        <span style={{ fontSize: who.post.length > 36 ? u(33) : u(43), lineHeight: 1.35 }}>{who.post}</span>
        <span className="ft-i" style={{ marginTop: u(6) }}>
          {f.quotes[0]}
          {who.quote}
          {f.quotes[1]}
        </span>
      </Block>
    </>
  );
}

function BoardLabels({ f }: { f: FaceTexts['board'] }) {
  const side = (d: 'K' | 'P' | 'L' | 'R', x: number, y: number, turn: number) => (
    <span key={d} className="fr" style={{ left: u(x), top: u(y), transform: `rotate(${turn}deg)` }}>
      <Lines lines={[f[d][0]]} x={0} y={-1112} size={96} weight={700} color="#fff" />
      <Lines lines={[f[d][1]]} x={0} y={-1034} size={59.6} weight={700} color="#fff" />
    </span>
  );
  return [side('K', 1250, 1250, 0), side('R', 1250, 1250, 90), side('P', 1250, 1250, 180), side('L', 1250, 1250, 270)];
}

function face(src: string, f: FaceTexts | undefined, t: T): { size: Size; text: React.ReactNode } {
  const [, dir, a, b] = src.replace('.webp', '').split('/');
  if (dir === 'goals') return { size: GOAL, text: f && <GoalCard combo={a!} f={f} t={t} /> };
  if (dir === 'board') return { size: BOARD, text: f && a === 'front' && <BoardLabels f={f.board} /> };
  if (dir === 'ui') {
    if (a === 'ano' || a === 'nie')
      return { size: VOTE, text: f && <Lines lines={[a === 'ano' ? f.yes : f.no]} x={344} y={337} size={214} weight={900} color="#fff" caps /> };
    if (a === 'kritika' || a === 'antikampan') return { size: CARD, text: f && <OppositionCard card={a} f={f.opposition} /> };
    if (a === 'pomocky') return { size: CARD, text: f && <HelperCard f={f.helper} /> };
  }
  if (dir === 'cards') {
    if (b === '0') return { size: CARD, text: f && <PartyCard id={a as OrientationId} t={t} /> };
    const c = CARD_BY_ID[`${a}-${b}`];
    const texts = f ?? (c && SK_FIXED.titles?.[c.id] ? (SK_FIXED as FaceTexts) : undefined);
    if (c) return { size: CARD, text: texts && <PlayingCard c={c} f={texts} t={t} /> };
  }
  return { size: CARD, text: null };
}

/**
 * A picture with its text in the player's language. It behaves like <img> with `object-fit: contain`:
 * CSS gives the box (`.pic` itself has the proportions of the picture).
 */
export function Pic({ src, alt, className, onClick }: {
  src: string;
  alt: string;
  className?: string;
  onClick?: () => void;
}) {
  const { lang } = useLang();
  const t = useT();
  const { size, text } = face(src, FACES[lang], t);
  const [w, h] = size;
  return (
    <span className={`pic${className ? ` ${className}` : ''}`} style={{ '--w': w, '--h': h } as React.CSSProperties} onClick={onClick}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={text ? `/blank${src}` : src} alt={alt} draggable={false} />
      {text && (
        <span className="pic-text" aria-hidden="true">
          <span>{text}</span>
        </span>
      )}
    </span>
  );
}
