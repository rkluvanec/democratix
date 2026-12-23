import { accounts } from '@/server/accounts';
import { requireUser } from '@/server/auth';
import { body, handle } from '@/server/http';
import { myAccount, setNickname } from '@/server/profile';
import { rateLimit } from '@/server/security';

export async function GET(req: Request) {
  return handle(async () => {
    await rateLimit(req, 'me');
    return myAccount(await requireUser(req));
  });
}

/** Chooses or changes the nickname ({ name }). */
export async function PUT(req: Request) {
  const b = await body(req);
  return handle(async () => {
    await rateLimit(req, 'account');
    return setNickname(await requireUser(req), b.name);
  });
}

/** Deletes the caller's account for good. */
export async function DELETE(req: Request) {
  return handle(async () => {
    await rateLimit(req, 'account');
    await accounts().remove(await requireUser(req));
    return { ok: true };
  });
}
