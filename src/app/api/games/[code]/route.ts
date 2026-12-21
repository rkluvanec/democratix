import { after } from 'next/server';
import { runBots } from '@/server/bots';
import { getView } from '@/server/games';
import { handle } from '@/server/http';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const u = new URL(req.url);
  after(() => runBots(code.toUpperCase()).catch((e) => console.error('bots failed', e)));
  return handle(() => getView(code, u.searchParams.get('p'), req.headers.get('x-dx-token')));
}
