import { after } from 'next/server';
import { runBots } from '@/server/bots';
import { postChat } from '@/server/games';
import { body, handle } from '@/server/http';

export const maxDuration = 60;

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const b = await body(req);
  after(() => runBots(code.toUpperCase()).catch((e) => console.error('bots failed', e)));
  return handle(async () => {
    await postChat(code, b.playerId, req.headers.get('x-dx-token'), b.text);
    return { ok: true };
  });
}
