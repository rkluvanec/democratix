import { after } from 'next/server';
import { joinLobby } from '@/server/games';
import { body, codeParam, handle, notFound } from '@/server/http';
import { rateLimit } from '@/server/security';
import { translateChat } from '@/server/translate';

export const maxDuration = 30;

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const code = await codeParam(ctx);
  if (!code) return notFound();
  const b = await body(req);
  return handle(async () => {
    await rateLimit(req, 'join');
    const session = await joinLobby(code, b.name, b.lang);
    after(() => translateChat(code).catch((e) => console.error('translation failed', e)));
    return session;
  });
}
