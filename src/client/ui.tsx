'use client';

import { CARD_BY_ID } from '@/engine/cards';
import { ORIENTATIONS, comboName, type Combo, type Dir } from '@/engine/orientations';
import type { PublicPlayer } from '@/engine/view';

export const DIR_COLOR: Record<Dir, string> = {
  L: 'var(--red)',
  R: 'var(--green)',
  K: 'var(--blue)',
  P: 'var(--yellow)',
  CE: 'var(--grey)',
  US: 'var(--grey)',
};

export const FIGURE_COLORS = ['#f4f4f4', '#4fb3c9', '#f2a65a', '#5b8def', '#c77dff'];

export function playerColor(players: { id: string }[], id: string | null | undefined) {
  const i = players.findIndex((p) => p.id === id);
  return FIGURE_COLORS[i] ?? '#888';
}

export function ComboBadge({ combo }: { combo: Combo }) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 6,
        fontSize: 12,
        fontWeight: 600,
        background: `linear-gradient(90deg, ${DIR_COLOR[combo.econ]} 50%, ${DIR_COLOR[combo.social]} 50%)`,
        color: '#111',
      }}
    >
      {comboName(combo)}
    </span>
  );
}

export function Figure({ color, size = 18 }: { color: string; size?: number }) {
  // Meeple-like silhouette.
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path
        fill={color}
        stroke="#000"
        strokeWidth="0.8"
        d="M12 2a3.5 3.5 0 0 1 3.4 4.3c2.9.6 6.6 1.9 6.6 3.7 0 1.3-2.4 1.6-4.3 1.6l3 8.9c.2.8-.3 1.5-1.1 1.5h-4.2L12 16.5 8.6 22H4.4c-.8 0-1.3-.7-1.1-1.5l3-8.9C4.4 11.6 2 11.3 2 10c0-1.8 3.7-3.1 6.6-3.7A3.5 3.5 0 0 1 12 2z"
      />
    </svg>
  );
}

export function CardView({
  id,
  selected,
  onClick,
  small,
  children,
}: {
  id: string;
  selected?: boolean;
  onClick?: () => void;
  small?: boolean;
  children?: React.ReactNode;
}) {
  const c = CARD_BY_ID[id];
  if (!c) return <div>?</div>;
  const dir = ORIENTATIONS[c.deck].dir;
  const w = small ? 120 : 150;
  return (
    <div
      onClick={onClick}
      style={{
        width: w,
        minHeight: small ? 150 : 200,
        borderRadius: 10,
        border: `2px solid ${selected ? '#fff' : '#000'}`,
        boxShadow: selected ? '0 0 0 3px #fff8' : undefined,
        background: '#1d1d22',
        overflow: 'hidden',
        cursor: onClick ? 'pointer' : 'default',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        fontSize: small ? 11 : 12,
      }}
    >
      {c.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={c.image} alt={c.name} style={{ width: '100%', display: 'block' }} />
      ) : (
        <>
          <div style={{ background: DIR_COLOR[dir], color: '#111', padding: '4px 6px', fontWeight: 700 }}>
            {c.value ? (
              <span
                style={{
                  display: 'inline-flex',
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  background: '#111',
                  color: '#fff',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 6,
                }}
              >
                {c.value}
              </span>
            ) : null}
            {c.name}
          </div>
          <div style={{ padding: 6, flex: 1 }}>
            <div className="muted" style={{ fontSize: 10, textTransform: 'uppercase', marginBottom: 4 }}>
              {c.kind === 'promise' ? 'Sľub' : 'Aktivita'} · {ORIENTATIONS[c.deck].name}
            </div>
            {c.text}
          </div>
        </>
      )}
      {children}
    </div>
  );
}

export function PlayerChip({ p, players, me }: { p: PublicPlayer; players: PublicPlayer[]; me: string | null }) {
  return (
    <span className="row" style={{ gap: 4, fontWeight: p.id === me ? 700 : 400, opacity: p.eliminated ? 0.5 : 1 }}>
      <Figure color={playerColor(players, p.id)} />
      {p.name}
    </span>
  );
}
