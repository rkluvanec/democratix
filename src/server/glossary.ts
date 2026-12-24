// Words of the game in all languages, for the prompts of AI players and of the chat translator.
import { CARDS } from '@/engine/cards';
import { DICT } from '@/i18n/dict';
import { LANGS, type Lang } from '@/i18n/text';

/** Languages as the (Slovak) prompts call them. */
export const IN_LANG: Record<Lang, string> = { sk: 'po slovensky', cs: 'po česky', en: 'po anglicky (British English)', de: 'po nemecky (hráčom tykaj)' };

const WORDS: Record<Lang, string[]> = {
  sk: 'volič, poslanec, sľub, aktivita, predvolebná kampaň, balíček, koalícia, opozícia, premiér, parlamentné výbory, tlačový brífing, poslanecké grémium, Konštruktívna kritika, Antikampaň, ľavica, pravica, konzervatívny, progresívny, centristi, umiernení'.split(', '),
  cs: 'volič, poslanec, slib, aktivita, předvolební kampaň, balíček, koalice, opozice, premiér, parlamentní výbory, tiskový brífink, poslanecké grémium, Konstruktivní kritika, Antikampaň, levice, pravice, konzervativní, progresivní, centristé, umírnění'.split(', '),
  en: "voter, MP, promise, activity, election campaign, deck, coalition, opposition, prime minister, parliamentary committees, press briefing, leaders' meeting, Constructive criticism, Negative campaign, left, right, conservative, progressive, centrists, moderates".split(', '),
  de: 'Wähler, Abgeordnete, Versprechen, Aktivität, Wahlkampf, Deck, Koalition, Opposition, Premier, Parlamentsausschüsse, Pressebriefing, Ältestenrat, Konstruktive Kritik, Negativkampagne, links, rechts, konservativ, progressiv, Zentristen, Gemäßigte'.split(', '),
};

/** "volič = voter, poslanec = MP, …" */
export const glossary = (lang: Lang) => WORDS.sk.map((w, i) => `${w} = ${WORDS[lang][i]}`).join(', ');

const local = (name: string, lang: Lang) => DICT[lang]?.[name] ?? name;
/** A name from the game (card, party, AI player; in Slovak) in the given languages: "sk Olympiáda, en Olympics". */
export const inLangs = (name: string, langs: readonly Lang[]) => langs.map((l) => `${l} ${local(name, l)}`).join(', ');

/** Cards (Slovak names) that a text written in any language mentions by their full name. */
export function cardsIn(text: string): string[] {
  const low = text.toLowerCase();
  return [...new Set(CARDS.map((c) => c.name))].filter((name) => LANGS.some((l) => low.includes(local(name, l).toLowerCase())));
}
