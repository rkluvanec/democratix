import { after } from 'next/server';
import type { Action } from '@/engine/engine';
import { runBots } from '@/server/bots';
import { act } from '@/server/games';
import { body, codeParam, handle, notFound } from '@/server/http';

export const maxDuration = 60;

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const code = await codeParam(ctx);
  if (!code) return notFound();
  const b = await body(req);
  return handle(async () => {
    await act(code, b.playerId, req.headers.get('x-dx-token'), b.action as Action);
    after(() => runBots(code).catch((e) => console.error('bots failed', e)));
    return { ok: true };
  });
}
