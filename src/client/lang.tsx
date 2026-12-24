'use client';

import { createContext, isValidElement, useCallback, useContext, useMemo, useState, Fragment } from 'react';
import { useRouter } from 'next/navigation';
import { DICT } from '@/i18n/dict';
import { LANGS, LANG_COOKIE, LANG_NAME, PLACEHOLDER, msg, pluralForm, render, type Lang, type Params, type Text } from '@/i18n/text';

const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'sk', setLang: () => {} });
export const useLang = () => useContext(LangContext);

/** The language comes from a cookie, so that already the first page from the server is in it. */
export function LangProvider({ initial, children }: { initial: Lang; children: React.ReactNode }) {
  const [lang, set] = useState(initial);
  const router = useRouter();
  const setLang = useCallback((l: Lang) => {
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
    set(l);
    router.refresh(); // titles of pages come from the server, also of the prefetched ones
  }, [router]);
  const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

/** Puts a text into the player's language; the text is written in the code in Slovak. */
export interface T {
  (text: Text, values?: Params): string;
  /** The same with elements among the values. Texts given as values must be translated already. */
  rich: (text: string, values: Record<string, React.ReactNode>) => React.ReactNode;
}

export function translator(lang: Lang): T {
  const dict = DICT[lang];
  const t = ((text: Text, values?: Params) => render(lang, dict, values && typeof text === 'string' ? msg(text, values) : text)) as T;
  t.rich = (text, values) => {
    const out: React.ReactNode[] = [];
    const template = dict?.[text] ?? text;
    let from = 0;
    for (const m of template.matchAll(PLACEHOLDER)) {
      const v = values[m[1]!];
      out.push(template.slice(from, m.index), m[2] === undefined ? v : pluralForm(lang, Number(v), m[2].split('|')));
      from = m.index + m[0].length;
    }
    out.push(template.slice(from));
    return out.map((x, i) => (isValidElement(x) || Array.isArray(x) ? <Fragment key={i}>{x}</Fragment> : x));
  };
  return t;
}

export function useT(): T {
  const { lang } = useLang();
  return useMemo(() => translator(lang), [lang]);
}

/** Czech goes by the country: "CS" says little to players. */
const LANG_SHORT: Record<Lang, string> = { sk: 'SK', cs: 'CZ', en: 'EN', de: 'DE' };

export function LangSwitch({ className }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <span className={`lang-switch${className ? ` ${className}` : ''}`} role="group" aria-label="Jazyk / Language">
      {LANGS.map((l) => (
        <button key={l} type="button" lang={l} title={LANG_NAME[l]} aria-label={LANG_NAME[l]} aria-pressed={l === lang} onClick={() => setLang(l)}>
          {LANG_SHORT[l]}
        </button>
      ))}
    </span>
  );
}
