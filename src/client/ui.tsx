'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { CARD_BY_ID } from '@/engine/cards';
import { comboKey, comboName, ORIENTATIONS, type Combo, type Dir } from '@/engine/orientations';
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

/** The party's direction colour(s) as a background; a centrist axis adds none. */
export function comboEdge(c: Combo): string {
  const cols = [c.social, c.econ].filter((d) => d !== 'CE' && d !== 'US').map((d) => DIR_COLOR[d]);
  if (cols.length === 0) return 'var(--grey)';
  if (cols.length === 1) return cols[0]!;
  return `linear-gradient(90deg, ${cols[0]} 0 50%, ${cols[1]} 50% 100%)`;
}

export const goalImage = (c: Combo) => `/goals/${comboKey(c)}.webp`;
export const cardImage = (id: string | null | undefined) => (id && CARD_BY_ID[id]?.image) || '/ui/back.webp';

/** Opens an image (card, goal) enlarged. */
export const ZoomContext = createContext<(src: string | null) => void>(() => {});
export const useZoom = () => useContext(ZoomContext);

export function ComboBadge({ combo, p }: { combo: Combo; p?: PublicPlayer }) {
  const title = p
    ? [ORIENTATIONS[p.econ].name, ORIENTATIONS[p.social].name, p.extra && ORIENTATIONS[p.extra].name].filter(Boolean).join(' · ')
    : undefined;
  return (
    <span
      className="badge"
      title={title}
      style={{ background: '#000', color: '#fff', border: '1px solid #555', display: 'inline-flex', gap: 5, alignItems: 'center' }}
    >
      <span style={{ width: 10, height: 10, borderRadius: 2, flex: '0 0 auto', background: DIR_COLOR[combo.social] }} />
      <span style={{ width: 10, height: 10, borderRadius: 2, flex: '0 0 auto', background: DIR_COLOR[combo.econ] }} />
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{comboName(combo)}</span>
    </span>
  );
}

/** Voter / poslanec figure. `size` in px, or a CSS length such as '30%'. */
export function Figure({ color, size = 18, title }: { color: string; size?: number | string; title?: string }) {
  const css = typeof size === 'string';
  return (
    <svg
      width={css ? undefined : size}
      height={css ? undefined : size}
      style={css ? { width: size, height: 'auto', aspectRatio: '1', flex: '0 0 auto' } : { flex: '0 0 auto' }}
      viewBox="0 0 24 24"
      aria-hidden={!title}
      role={title ? 'img' : undefined}
    >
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

/**
 * Card artwork. Give `width` (px) for a fixed size, or `fill` to take the parent's height
 * (the parent decides the size; the card keeps its proportions).
 */
export function CardView({
  id,
  src,
  width,
  fill,
  selected,
  dim,
  onClick,
  zoom = true,
  className,
  children,
}: {
  id?: string | null;
  /** Explicit image (overrides the card's own). */
  src?: string;
  width?: number;
  fill?: boolean;
  selected?: boolean;
  dim?: boolean;
  onClick?: () => void;
  /** Without onClick: click opens the card enlarged. */
  zoom?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const setZoom = useZoom();
  const c = id ? CARD_BY_ID[id] : undefined;
  const img = src ?? cardImage(id);
  const click = onClick ?? (zoom && (c || src) ? () => setZoom(img) : undefined);
  return (
    <div
      onClick={click}
      data-card={id ?? undefined}
      className={['card', fill ? 'card-fill' : '', onClick ? 'selectable' : click ? 'zoomable' : '', selected ? 'selected' : '', className ?? '']
        .filter(Boolean)
        .join(' ')}
      title={c ? `${c.name} – ${c.text}` : undefined}
      style={{ width: fill ? undefined : width, opacity: dim ? 0.45 : 1 }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="card-img" src={img} alt={c?.name ?? 'karta'} draggable={false} />
      {children && <div className="card-overlay">{children}</div>}
    </div>
  );
}

export function Img({ src, width, alt, style }: { src: string; width: number; alt: string; style?: React.CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} width={width} alt={alt} draggable={false} style={{ display: 'block', borderRadius: 10, ...style }} />;
}

export function PlayerChip({ p, players, me }: { p: PublicPlayer; players: PublicPlayer[]; me: string | null }) {
  return (
    <span className="row" style={{ gap: 4, fontWeight: p.id === me ? 900 : 700, opacity: p.eliminated ? 0.5 : 1, display: 'inline-flex', flexWrap: 'nowrap' }}>
      <Figure color={playerColor(players, p.id)} />
      {p.name}
      {p.id === me && <span className="muted" style={{ fontWeight: 400 }}>(ty)</span>}
    </span>
  );
}

/**
 * Dialog over the game. `onClose` makes it dismissable (backdrop / ✕);
 * `minimizable` lets the player hide it to look at the table and reopen it.
 */
export function Modal({
  title,
  children,
  footer,
  onClose,
  minimizable,
  aside,
  wide,
  narrow,
}: {
  title: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onClose?: () => void;
  minimizable?: boolean;
  /** Shown in the header on the right (e.g. the countdown). */
  aside?: React.ReactNode;
  wide?: boolean;
  narrow?: boolean;
}) {
  const [min, setMin] = useState(false);
  useEffect(() => {
    if (!onClose) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  if (min)
    return (
      <button className="modal-pill primary" onClick={() => setMin(false)}>
        ▲ {title}
      </button>
    );
  return (
    <div className="modal-back" onClick={onClose}>
      <div className={`modal${wide ? ' wide' : narrow ? ' narrow' : ''}`} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <span className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
            {aside}
            {minimizable && (
              <button className="small" onClick={() => setMin(true)} title="Skryť okno a pozrieť sa na stôl">
                Skryť
              </button>
            )}
            {onClose && (
              <button className="small" onClick={onClose} aria-label="Zavrieť">
                ✕
              </button>
            )}
          </span>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}
