import { createLobby } from '@/server/games';
import { body, handle } from '@/server/http';
import { rateLimit } from '@/server/security';

export async function POST(req: Request) {
  const b = await body(req);
  return handle(async () => {
    await rateLimit(req, 'create');
    return createLobby(b.name, b.lang);
  });
}
