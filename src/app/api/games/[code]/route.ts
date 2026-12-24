import { after } from 'next/server';
import { runBots } from '@/server/bots';
import { ApiError, getView } from '@/server/games';
import { codeParam, handle, notFound } from '@/server/http';
import { rateLimit } from '@/server/security';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const code = await codeParam(ctx);
  if (!code) return notFound();
  const u = new URL(req.url);
  return handle(async () => {
    try {
      const view = await getView(code, u.searchParams.get('p'), req.headers.get('x-dx-token'), u.searchParams.get('l'));
      after(() => runBots(code).catch((e) => console.error('bots failed', e)));
      return view;
    } catch (e) {
      // Guessing codes: a missing game counts against the caller's lookup limit.
      if (e instanceof ApiError && e.status === 404) await rateLimit(req, 'miss');
      throw e;
    }
  });
}
