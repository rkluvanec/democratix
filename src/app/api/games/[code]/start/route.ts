import { after } from 'next/server';
import { runBots } from '@/server/bots';
import { startGame } from '@/server/games';
import { body, codeParam, handle, notFound } from '@/server/http';

export const maxDuration = 60;

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const code = await codeParam(ctx);
  if (!code) return notFound();
  const b = await body(req);
  return handle(async () => {
    await startGame(code, b.playerId, req.headers.get('x-dx-token'));
    after(() => runBots(code).catch((e) => console.error('bots failed', e)));
    return { ok: true };
  });
}
