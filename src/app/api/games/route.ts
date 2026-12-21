import { createLobby } from '@/server/games';
import { body, handle } from '@/server/http';

export async function POST(req: Request) {
  const b = await body(req);
  return handle(() => createLobby(b.name));
}
