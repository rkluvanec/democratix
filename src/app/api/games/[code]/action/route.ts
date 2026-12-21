import type { Action } from '@/engine/engine';
import { act } from '@/server/games';
import { body, handle } from '@/server/http';

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const b = await body(req);
  return handle(async () => {
    await act(code, b.playerId, req.headers.get('x-dx-token'), b.action as Action);
    return { ok: true };
  });
}
