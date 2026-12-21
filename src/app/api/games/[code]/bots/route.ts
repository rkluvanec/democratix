import { addBot, removeBot } from '@/server/games';
import { body, codeParam, handle, notFound } from '@/server/http';
import { rateLimit } from '@/server/security';

/** Host adds a bot ({ level }) or removes one ({ remove: botId }) in the lobby. */
export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const code = await codeParam(ctx);
  if (!code) return notFound();
  const b = await body(req);
  const token = req.headers.get('x-dx-token');
  return handle(async () => {
    await rateLimit(req, 'lobby');
    if (b.remove) await removeBot(code, b.playerId, token, b.remove);
    else await addBot(code, b.playerId, token, b.level);
    return { ok: true };
  });
}
