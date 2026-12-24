import { after } from 'next/server';
import { setReader } from '@/server/games';
import { body, codeParam, handle, notFound } from '@/server/http';
import { rateLimit } from '@/server/security';
import { translateChat } from '@/server/translate';

export const maxDuration = 30;

/** A player reads the game in another language, or turns the translation of the chat on or off. */
export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const code = await codeParam(ctx);
  if (!code) return notFound();
  const b = await body(req);
  return handle(async () => {
    await rateLimit(req, 'lobby');
    await setReader(code, b.playerId, req.headers.get('x-dx-token'), b.lang, b.original);
    after(() => translateChat(code).catch((e) => console.error('translation failed', e)));
    return { ok: true };
  });
}
