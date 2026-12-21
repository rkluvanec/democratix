import { backToLobby } from '@/server/games';
import { body, handle } from '@/server/http';

/** After the game ended: return the room to its lobby (same players and bots). */
export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const b = await body(req);
  return handle(async () => {
    await backToLobby(code, b.playerId, req.headers.get('x-dx-token'));
    return { ok: true };
  });
}
