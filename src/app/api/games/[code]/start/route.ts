import { after } from 'next/server';
import { runBots } from '@/server/bots';
import { startGame } from '@/server/games';
import { body, handle } from '@/server/http';

export const maxDuration = 60;

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const b = await body(req);
  after(() => runBots(code.toUpperCase()).catch((e) => console.error('bots failed', e)));
  return handle(async () => {
    await startGame(code, b.playerId, req.headers.get('x-dx-token'));
    return { ok: true };
  });
}
