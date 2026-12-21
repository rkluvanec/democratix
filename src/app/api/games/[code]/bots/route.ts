import { addBot, removeBot } from '@/server/games';
import { body, handle } from '@/server/http';

/** Host adds a bot ({ level }) or removes one ({ remove: botId }) in the lobby. */
export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const b = await body(req);
  const token = req.headers.get('x-dx-token');
  return handle(async () => {
    if (b.remove) await removeBot(code, b.playerId, token, b.remove);
    else await addBot(code, b.playerId, token, b.level);
    return { ok: true };
  });
}
