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
  translate,
  setTranslate,
  disabled,
  fill,
}: {
  chat: ChatMessage[];
  players: { id: string }[];
  /** Null when the viewer cannot write (spectator). */
  send: ((text: string) => Promise<boolean>) | null;
  /** Messages of other people are shown in the reader's language (AI players always write in it). */
  translate: boolean;
  setTranslate: (on: boolean) => void;
  /** Reason why writing is not allowed right now. */
  disabled?: string;
  /** Take the parent's remaining height (game screen) instead of a fixed one. */
  fill?: boolean;
}) {
  const t = useT();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  // Translated messages that the reader switched back to the original.
  const [originals, setOriginals] = useState<number[]>([]);
  const translated = (m: ChatMessage) => !m.bot && translate && !!m.tr && m.tr !== m.text;
  const shown = (m: ChatMessage) => (m.bot || (translate && !originals.includes(m.id)) ? (m.tr ?? m.text) : m.text);
  // A translation arrives a moment after its message and may be longer.
  const last = `${chat.at(-1)?.id ?? 0} ${chat.filter((m) => m.tr).length} ${translate}`;
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [last]);
  return (
    <div className={`panel col${fill ? ' fill-panel' : ''}`}>
      <div className="chat-head">
        <h3>{t('Chat')}</h3>
        <label className="switch">
          <input type="checkbox" role="switch" checked={translate} onChange={(e) => setTranslate(e.target.checked)} />
          {t('Automatický preklad')}
        </label>
      </div>
      <div ref={box} className="col" style={{ gap: 4, overflow: 'auto', fontSize: 13, ...(fill ? { flex: '1 1 0', minHeight: 0 } : { maxHeight: 260 }) }}>
        {chat.length === 0 && <span className="muted">{t('Zatiaľ ticho. Dohodnite sa na koalícii, hlasoch alebo pomoci.')}</span>}
        {chat.map((m) => (
          <div key={m.id} style={{ overflowWrap: 'anywhere' }}>
            <strong style={{ color: playerColor(players, m.from) }}>{m.name}</strong>
            {m.bot && <span className="muted"> (bot)</span>}: {shown(m)}
            {translated(m) && (
              <button
                type="button"
                className="chat-tr"
                title={t(originals.includes(m.id) ? 'Zobraziť preklad' : 'Zobraziť originál')}
                onClick={() => setOriginals((o) => (o.includes(m.id) ? o.filter((x) => x !== m.id) : [...o, m.id]))}
              >
                {t(originals.includes(m.id) ? 'originál' : 'preložené')}
              </button>
            )}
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
