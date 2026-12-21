'use client';

import { CARD_BY_ID } from '@/engine/cards';
import { comboKey, comboName, type Combo, type Dir } from '@/engine/orientations';
import type { PublicPlayer } from '@/engine/view';

export const DIR_COLOR: Record<Dir, string> = {
  L: 'var(--red)',
  R: 'var(--green)',
  K: 'var(--blue)',
  P: 'var(--yellow)',
  CE: 'var(--grey)',
  US: 'var(--grey)',
};

/** Voter figure colours (one per seat). */
export const FIGURE_COLORS = ['#ffffff', '#3fd0d4', '#ff9f43', '#ff6fb5', '#b388ff'];

export function playerColor(players: { id: string }[], id: string | null | undefined) {
  const i = players.findIndex((p) => p.id === id);
  return FIGURE_COLORS[i] ?? '#888';
}

export const goalImage = (c: Combo) => `/goals/${comboKey(c)}.webp`;

export function ComboBadge({ combo }: { combo: Combo }) {
  return (
    <span className="badge" style={{ background: '#000', color: '#fff', border: '1px solid #555', display: 'inline-flex', gap: 5, alignItems: 'center' }}>
      <span style={{ width: 10, height: 10, borderRadius: 2, background: DIR_COLOR[combo.social] }} />
      <span style={{ width: 10, height: 10, borderRadius: 2, background: DIR_COLOR[combo.econ] }} />
      {comboName(combo).toUpperCase()}
    </span>
  );
}

export function Figure({ color, size = 18, title }: { color: string; size?: number; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden={!title} role={title ? 'img' : undefined}>
      {title && <title>{title}</title>}
      <path
        fill={color}
        stroke="#000"
        strokeWidth="1"
        d="M12 2a3.5 3.5 0 0 1 3.4 4.3c2.9.6 6.6 1.9 6.6 3.7 0 1.3-2.4 1.6-4.3 1.6l3 8.9c.2.8-.3 1.5-1.1 1.5h-4.2L12 16.5 8.6 22H4.4c-.8 0-1.3-.7-1.1-1.5l3-8.9C4.4 11.6 2 11.3 2 10c0-1.8 3.7-3.1 6.6-3.7A3.5 3.5 0 0 1 12 2z"
      />
    </svg>
  );
}

/** Card artwork. `width` in px. */
export function CardView({
  id,
  width = 150,
  selected,
  dim,
  onClick,
  children,
}: {
  id: string;
  width?: number;
  selected?: boolean;
  dim?: boolean;
  onClick?: () => void;
  children?: React.ReactNode;
}) {
  const c = CARD_BY_ID[id];
  const src = c?.image ?? '/ui/back.webp';
  return (
    <div
      onClick={onClick}
      className={onClick ? 'selectable' : undefined}
      title={c ? `${c.name} – ${c.text}` : undefined}
      style={{
        width,
        position: 'relative',
        borderRadius: width * 0.06,
        outline: selected ? '3px solid #fff' : 'none',
        outlineOffset: 3,
        opacity: dim ? 0.45 : 1,
        transform: selected ? 'translateY(-8px)' : undefined,
        flex: '0 0 auto',
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="card-img" src={src} alt={c?.name ?? 'karta'} draggable={false} />
      {children && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, flexWrap: 'wrap', padding: '30% 8%' }}>
          {children}
        </div>
      )}
    </div>
  );
}

export function Img({ src, width, alt, style }: { src: string; width: number; alt: string; style?: React.CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} width={width} alt={alt} draggable={false} style={{ display: 'block', borderRadius: 10, ...style }} />;
}

export function PlayerChip({ p, players, me }: { p: PublicPlayer; players: PublicPlayer[]; me: string | null }) {
  return (
    <span className="row" style={{ gap: 4, fontWeight: p.id === me ? 900 : 700, opacity: p.eliminated ? 0.5 : 1, display: 'inline-flex' }}>
      <Figure color={playerColor(players, p.id)} />
      {p.name}
      {p.id === me && <span className="muted" style={{ fontWeight: 400 }}>(ty)</span>}
    </span>
  );
}
