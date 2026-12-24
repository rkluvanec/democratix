import 'server-only';
import { cookies } from 'next/headers';
import { DICT } from './dict';
import { LANG_COOKIE, isLang, render, type Lang, type Text } from './text';

/** Language of the page being rendered: the player's choice, or Slovak. */
export async function requestLang(): Promise<Lang> {
  const l = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(l) ? l : 'sk';
}

export async function serverText(t: Text): Promise<string> {
  const lang = await requestLang();
  return render(lang, DICT[lang], t);
}
