// Texts of the game. The Slovak wording is the source and also the key of every translation,
// so code reads naturally and a missing translation falls back to Slovak (i18n.test.ts finds those).
// A text travels as data (log entries, errors, tutorial steps) and is put into words on the reader's side.

export type Lang = 'sk' | 'cs' | 'en' | 'de';
/** Cookie with the player's choice. */
export const LANG_COOKIE = 'dx_lang';
export const LANGS: Lang[] = ['sk', 'cs', 'en', 'de'];
export const LANG_NAME: Record<Lang, string> = { sk: 'Slovenčina', cs: 'Čeština', en: 'English', de: 'Deutsch' };
export const isLang = (x: unknown): x is Lang => LANGS.includes(x as Lang);

/**
 * A text with values: `{name}` is replaced by the value, `{n|bod|body|bodov}` by the plural form for the number `n`.
 * A string value stays as it is (names of players); another text given as a value is translated too.
 */
export interface Msg {
  k: string;
  p?: Params;
  /** Starts with a capital letter. */
  up?: boolean;
}
/** Several texts in a row, joined by `sep`. */
export interface List {
  list: Value[];
  sep: string;
}
export type Value = string | number | Msg | List;
export type Params = Record<string, Value>;
/** A fixed text, or one with values. */
export type Text = string | Msg;

export type Dict = Record<string, string>;

export const msg = (k: string, p?: Params): Msg => (p ? { k, p } : { k });
export const list = (values: Value[], sep = ', '): List => ({ list: values, sep });

/** Slovak and Czech: 1 poslanec, 2–4 poslanci, 0 and 5+ poslancov (with two forms the second one is for all but 1). English and German: 1 and the rest. */
export function pluralForm(lang: Lang, n: number, forms: string[]): string {
  const many = Math.abs(n);
  const i = many === 1 ? 0 : (lang === 'sk' || lang === 'cs') && !(many >= 2 && many <= 4) ? 2 : 1;
  return forms[Math.min(i, forms.length - 1)]!;
}

export const PLACEHOLDER = /\{(\w+)(?:\|([^{}]*))?\}/g;

function word(lang: Lang, dict: Dict | null, v: Value | undefined): string {
  if (v === undefined) return '';
  if (typeof v === 'object') return 'list' in v ? v.list.map((x) => word(lang, dict, x)).join(v.sep) : render(lang, dict, v);
  return String(v);
}

/** The text in the given language; `dict` is null for Slovak. */
export function render(lang: Lang, dict: Dict | null, t: Text): string {
  if (typeof t === 'string') return dict?.[t] ?? t;
  const { k, p, up } = t;
  const template = dict?.[k] ?? k;
  const out = p
    ? template.replace(PLACEHOLDER, (_, name: string, forms?: string) =>
        forms === undefined ? word(lang, dict, p[name]) : pluralForm(lang, Number(p[name]), forms.split('|')),
      )
    : template;
  return up ? out.charAt(0).toUpperCase() + out.slice(1) : out;
}

/** Slovak wording: saved in the log and in errors, used in the prompts of AI players. */
export const sk = (t: Text): string => render('sk', null, t);
