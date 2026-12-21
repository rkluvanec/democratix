import { getView } from '@/server/games';
import { handle } from '@/server/http';

export const dynamic = 'force-dynamic';

export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const u = new URL(req.url);
  return handle(() => getView(code, u.searchParams.get('p'), req.headers.get('x-dx-token')));
}
