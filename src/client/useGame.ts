'use client';

import { createClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { rename } from '@/i18n/people';
import type { Text } from '@/i18n/text';
import { api, errorText, loadSession, type ClientView, type Session } from './api';
import type { Action } from '@/engine/engine';
import { useT, type T } from './lang';

const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPA_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = SUPA_URL && SUPA_ANON ? createClient(SUPA_URL, SUPA_ANON) : null;

/** AI players are called in the player's language; names and messages that people wrote stay as they are. */
function withLocalNames(view: ClientView, t: T): ClientView {
  const names = new Map(view.lobby.players.filter((p) => p.bot).map((p) => [p.name, t(p.name)]));
  return {
    ...view,
    lobby: rename(view.lobby, names),
    game: rename(view.game, names),
    chat: view.chat.map((m) => (m.bot ? { ...m, name: t(m.name) } : m)),
  };
}

export function useGame(code: string) {
  const [session, setSession] = useState<Session | null>(null);
  const [view, setView] = useState<ClientView | null>(null);
  const [error, setError] = useState<Text | null>(null);
  const [clockOffset, setClockOffset] = useState(0);
  const sessionRef = useRef<Session | null>(null);
  const inflight = useRef(false);

  const refresh = useCallback(async () => {
    if (inflight.current) return;
    inflight.current = true;
    try {
      const v = await api.view(code, sessionRef.current);
      setView((old) => (old && old.version > v.version ? old : v));
      setClockOffset(v.serverTime - Date.now());
    } catch (e) {
      setError(errorText(e));
    } finally {
      inflight.current = false;
    }
  }, [code]);

  useEffect(() => {
    const s = loadSession(code);
    sessionRef.current = s;
    setSession(s);
    void refresh();
  }, [code, refresh]);

  // Realtime pings (Supabase) + polling fallback. The ping key comes from the server (not the game code).
  const ping = view?.ping ?? null;
  useEffect(() => {
    let channel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
    if (supabase && ping) {
      channel = supabase
        .channel(`pings:${ping}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'dx_game_pings', filter: `code=eq.${ping}` }, () => {
          void refresh();
        })
        .subscribe();
    }
    const id = setInterval(() => void refresh(), supabase && ping ? 4000 : 1000);
    return () => {
      clearInterval(id);
      if (channel) void supabase!.removeChannel(channel);
    };
  }, [ping, refresh]);

  // Refetch right after a deadline passes (server applies timeouts on read).
  const deadline = view?.game?.deadline ?? null;
  useEffect(() => {
    if (deadline === null) return;
    const ms = deadline - (Date.now() + clockOffset) + 300;
    const id = setTimeout(() => void refresh(), Math.max(ms, 300));
    return () => clearTimeout(id);
  }, [deadline, clockOffset, refresh]);

  const act = useCallback(
    async (a: Action) => {
      if (!sessionRef.current) return;
      setError(null);
      try {
        await api.act(sessionRef.current, a);
      } catch (e) {
        setError(errorText(e));
      }
      await refresh();
    },
    [refresh],
  );

  const backToLobby = useCallback(async () => {
    if (!sessionRef.current) return;
    setError(null);
    try {
      await api.backToLobby(sessionRef.current);
    } catch (e) {
      setError(errorText(e));
    }
    await refresh();
  }, [refresh]);

  const sendChat = useCallback(
    async (text: string) => {
      if (!sessionRef.current) return false;
      setError(null);
      try {
        await api.chat(sessionRef.current, text);
        await refresh();
        return true;
      } catch (e) {
        setError(errorText(e));
        return false;
      }
    },
    [refresh],
  );

  const setNewSession = useCallback(
    (s: Session) => {
      sessionRef.current = s;
      setSession(s);
      void refresh();
    },
    [refresh],
  );

  const t = useT();
  const shown = useMemo(() => view && withLocalNames(view, t), [view, t]);

  return { session, setSession: setNewSession, view: shown, error, setError, act, sendChat, backToLobby, refresh, clockOffset };
}
