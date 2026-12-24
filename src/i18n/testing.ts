// For tests of the translations, not part of the app.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { CARDS } from '@/engine/cards';
import { ORIENTATIONS, comboName } from '@/engine/orientations';
import { DICT } from './dict';
import { LANGS, render, type Dict, type Lang, type Text } from './text';

/** Slovak on purpose: prompts, names and styles of AI players, and the drawing of printed cards (own texts in faces.*). */
const SKIP = /(\.test\.tsx?|\/engine\/(describe|strategy|cards|orientations)\.ts|\/server\/(bots|names|llm|glossary|translate)\.ts|\/src\/i18n\/.*)$/;
const CALLS = new Set(['t', 'rich', 'msg', 'fail', 'serverText', 'GameError', 'ApiError', 'CallError']);
const SLOVAK = /[áäčďéíĺľňóôŕšťúýž]/i;
/** Words of a text without diacritics: "Koniec hry", "Hlasuj NIE." */
const SENTENCE = /^[A-Z][a-z]+( [A-Za-z]+)+[.!?]?$/;

/** Names of the rivals in the tutorial, and an answer of a route that players never call. */
const NOT_TEXT = /^((Lucia|Štefan|Nina) \p{Lu}\p{L}+|Not found)$/u;

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []));

/** The languages with a dictionary: all but Slovak. */
export const TRANSLATED = LANGS.filter((l) => DICT[l]).map((lang) => ({ lang, dict: DICT[lang]! }));

/** Dictionaries that fail when a part of a text has no translation. */
const STRICT = Object.fromEntries(
  TRANSLATED.map(({ lang, dict }) => [
    lang,
    new Proxy(dict, {
      get: (d, k: string) => {
        if (!(k in d)) throw new Error(`No text in "${lang}" for "${k}"`);
        return d[k];
      },
    }),
  ]),
) as Record<Lang, Dict>;
export const translated = (lang: Lang, t: Text): string => render(lang, STRICT[lang], t);

/** All keys (with the place of their first use) and Slovak texts that cannot be translated. */
export function collect(root: string) {
  const keys = new Map<string, string>();
  /** Every literal, also those too short to tell that they are texts ('Kapitola' is one, 'coalition' is not). */
  const seen = new Set<string>();
  const loose: string[] = [];
  const add = (k: string, where: string) => k.trim() && !NOT_TEXT.test(k) && !keys.has(k) && keys.set(k, where);
  for (const c of CARDS) [c.name, c.text].forEach((k) => add(k, `card ${c.id}`));
  for (const o of Object.values(ORIENTATIONS)) [o.name, o.motto].forEach((k) => add(k, `party ${o.id}`));
  for (const econ of ['L', 'CE', 'R'] as const) for (const social of ['K', 'US', 'P'] as const) add(comboName({ econ, social }), 'goal');

  for (const file of files(root).filter((f) => !SKIP.test(f))) {
    const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const at = (n: ts.Node) => `${file.slice(root.length + 1)}:${source.getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
    /** The literals that an argument can turn out to be. */
    const literals = (n: ts.Expression): void => {
      if (ts.isStringLiteralLike(n)) add(n.text, at(n));
      else if (ts.isConditionalExpression(n)) [n.whenTrue, n.whenFalse].forEach(literals);
      else if (ts.isParenthesizedExpression(n)) literals(n.expression);
      else if (ts.isBinaryExpression(n)) [n.left, n.right].forEach(literals);
    };
    const visit = (n: ts.Node): void => {
      if ((ts.isCallExpression(n) || ts.isNewExpression(n)) && n.arguments?.[0]) {
        const f = n.expression;
        const name = ts.isIdentifier(f) ? f.text : ts.isPropertyAccessExpression(f) ? f.name.text : '';
        if (CALLS.has(name)) literals(n.arguments[0]);
      }
      if (ts.isStringLiteralLike(n)) {
        seen.add(n.text);
        if (SLOVAK.test(n.text) || SENTENCE.test(n.text)) add(n.text, at(n));
      }
      if (ts.isPropertyAssignment(n) && ts.isIdentifier(n.name)) seen.add(n.name.text);
      if ((ts.isJsxText(n) || ts.isTemplateLiteralToken(n)) && !ts.isNoSubstitutionTemplateLiteral(n) && SLOVAK.test(n.text)) loose.push(`${at(n)} ${n.text.trim()}`);
      ts.forEachChild(n, visit);
    };
    visit(source);
  }
  return { keys, seen, loose };
}
