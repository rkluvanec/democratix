import { callerProfile } from '@/server/auth';
import { handle } from '@/server/http';
import { leaderboard } from '@/server/profile';
import { rateLimit } from '@/server/security';

export async function GET(req: Request) {
  return handle(async () => {
    await rateLimit(req, 'board');
    return leaderboard(await callerProfile(req));
  });
}
