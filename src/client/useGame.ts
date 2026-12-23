'use client';

import { createClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Text } from '@/i18n/text';
import { api, errorText, loadSession, type ClientView, type Session } from './api';
import type { Action } from '@/engine/engine';

const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPA_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = SUPA_URL && SUPA_ANON ? createClient(SUPA_URL, SUPA_ANON) : null;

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

  return { session, setSession: setNewSession, view, error, setError, act, sendChat, backToLobby, refresh, clockOffset };
}
