import { callerProfile } from '@/server/auth';
import { joinLobby } from '@/server/games';
import { body, codeParam, handle, notFound } from '@/server/http';
import { rateLimit } from '@/server/security';

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const code = await codeParam(ctx);
  if (!code) return notFound();
  const b = await body(req);
  return handle(async () => {
    await rateLimit(req, 'join');
    // Only ranked rooms need the account; a friendly one stays open even if signing in cannot be checked.
    return joinLobby(code, b.name, await callerProfile(req).catch(() => null));
  });
}
