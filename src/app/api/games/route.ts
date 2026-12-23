import { callerProfile, requireUser } from '@/server/auth';
import { ApiError, createLobby } from '@/server/games';
import { body, handle } from '@/server/http';
import { rateLimit } from '@/server/security';

export async function POST(req: Request) {
  const b = await body(req);
  return handle(async () => {
    await rateLimit(req, 'create');
    if (b.ranked !== true) return createLobby(b.name);
    await requireUser(req);
    const me = await callerProfile(req);
    if (!me) throw new ApiError('Najprv si vyber prezývku', 403);
    return createLobby(null, me);
  });
}
