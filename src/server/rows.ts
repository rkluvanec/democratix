// Shared row access: load + optimistic read-modify-write.
import 'server-only';
import { sk, type Text } from '@/i18n/text';
import { store, type GameRow } from './store';

export class ApiError extends Error {
  constructor(
    public text: Text,
    public status = 400,
  ) {
    super(sk(text));
  }
}

export async function load(code: string): Promise<GameRow> {
  const row = await store().get(String(code).toUpperCase());
  if (!row) throw new ApiError('Hra s týmto kódom neexistuje', 404);
  return row;
}

/** Read-modify-write with optimistic concurrency. `fn` returns null for "no change". */
export async function mutate(code: string, fn: (row: GameRow) => GameRow | null): Promise<GameRow> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const row = await load(code);
    const next = fn(structuredClone(row));
    if (!next) return row;
    next.version = row.version + 1;
    if (await store().update(next)) return next;
  }
  throw new ApiError('Server je zaneprázdnený, skús znova', 409);
}

export const MAX_CHAT = 300;

export function pushChat(row: GameRow, msg: Omit<GameRow['chat'][number], 'id' | 'at'>, now: number) {
  const id = (row.chat.at(-1)?.id ?? 0) + 1;
  row.chat.push({ id, at: now, ...msg });
  if (row.chat.length > MAX_CHAT) row.chat.splice(0, row.chat.length - MAX_CHAT);
}
