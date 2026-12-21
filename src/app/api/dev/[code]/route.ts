// Dev only: let bots play a game until a phase/step is reached.
import { NextResponse } from 'next/server';
import { devSimulate } from '@/server/games';
import { body, handle } from '@/server/http';

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  if (process.env.NODE_ENV === 'production' && process.env.DX_DEV_TOOLS !== '1')
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { code } = await ctx.params;
  const b = await body(req);
  return handle(() => devSimulate(code, String(b.until ?? ''), Number(b.maxSteps ?? 500), b.skip as string | undefined));
}
