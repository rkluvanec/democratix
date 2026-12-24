'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChatMessage } from './api';
import { useT } from './lang';
import { playerColor } from './ui';

export function BotBadge({ level }: { level: string }) {
  const t = useT();
  return (
    <span className="badge" style={{ background: '#3fd0d4', color: '#000' }} title={t('Hráča ovláda počítač')}>
      BOT · {t(level).toUpperCase()}
    </span>
  );
}

export function Chat({
  chat,
  players,
  send,
  disabled,
  fill,
}: {
  chat: ChatMessage[];
  players: { id: string }[];
  /** Null when the viewer cannot write (spectator). */
  send: ((text: string) => Promise<boolean>) | null;
  /** Reason why writing is not allowed right now. */
  disabled?: string;
  /** Take the parent's remaining height (game screen) instead of a fixed one. */
  fill?: boolean;
}) {
  const t = useT();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const last = chat.at(-1)?.id ?? 0;
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [last]);
  return (
    <div className={`panel col${fill ? ' fill-panel' : ''}`}>
      <h3>{t('Chat')}</h3>
      <div ref={box} className="col" style={{ gap: 4, overflow: 'auto', fontSize: 13, ...(fill ? { flex: '1 1 0', minHeight: 0 } : { maxHeight: 260 }) }}>
        {chat.length === 0 && <span className="muted">{t('Zatiaľ ticho. Dohodnite sa na koalícii, hlasoch alebo pomoci.')}</span>}
        {chat.map((m) => (
          <div key={m.id} style={{ overflowWrap: 'anywhere' }}>
            <strong style={{ color: playerColor(players, m.from) }}>{m.name}</strong>
            {m.bot && <span className="muted"> (bot)</span>}: {m.text}
          </div>
        ))}
      </div>
      {send && (
        <form
          className="row"
          style={{ flexWrap: 'nowrap' }}
          onSubmit={async (e) => {
            e.preventDefault();
            const line = text.trim();
            if (!line || busy) return;
            setBusy(true);
            if (await send(line)) setText('');
            setBusy(false);
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={300}
            placeholder={disabled ?? t('Napíš správu…')}
            disabled={!!disabled}
            style={{ flex: 1, minWidth: 0 }}
          />
          <button type="submit" disabled={!!disabled || busy || !text.trim()}>
            {t('Poslať')}
          </button>
        </form>
      )}
    </div>
  );
}
