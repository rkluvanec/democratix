import { joinLobby } from '@/server/games';
import { body, handle } from '@/server/http';

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const b = await body(req);
  return handle(() => joinLobby(code, b.name));
}
