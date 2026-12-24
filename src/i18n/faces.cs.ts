// Czech texts printed on the cards. `|` marks where a line of the title breaks on the card.

import type { FaceTexts } from './faces';
import { byCard } from './titles';

/** Names of the playing cards 1–8 of each deck. */
const TITLES = byCard({
  socialisti: [
    'Kampaň|na hodech',
    'Guláš zdarma',
    'Vzpomínkový|optimismus',
    'Konec dvojímu|metru',
    'Stranický|galavečer',
    'Třinácté|důchody',
    'Nemocnice|v každém|městě',
    'Dotace pro|sportoviště',
  ],
  kolektivisti: [
    'Oslavy|svátku práce',
    'Podpora|od odborářů',
    'Návštěva|továrny',
    'Stávka|zaměstnanců',
    'Dojíždění|za prací',
    'Bezplatná|vlaková|doprava',
    'Zvýšení|minimální|mzdy',
    'Podpora|lokálního|potravinářství',
  ],
  centristi: [
    'Diskuse v rádiu',
    'Reklama|na internetu',
    'Volební|průzkum',
    'Kritika na|sociální síti',
    'Voličský|průkaz',
    'Odborná|konsolidace|rozpočtu',
    'Harmonogram|výstavby|dálniční sítě',
    'Doklady|v telefonu',
  ],
  individualisti: [
    'Primárky',
    'Kampaň|ve městech',
    'Stranický|sjezd',
    'Investigativní|novinář',
    'Jednání|o koalici',
    'Zavedení|rovné daně',
    'Objednání|k lékaři|za příplatek',
    'Nižší odvody|pro malé|podnikatele',
  ],
  kapitalisti: [
    'Společensky|odpovědné|podnikání',
    'Silné|akciové trhy',
    'Hackathon',
    'Soukromé|masmédium',
    'Kartelová|dohoda',
    'Zrušení státní|zdravotní|pojišťovny',
    'Soukromé|věznice',
    'Zrušení daně|z obchodu|s kryptoměnami',
  ],
  nacionalisti: [
    'Návštěva|národního|parku',
    'Folklorní|slavnosti',
    'Olympijská|medaile',
    'Každý bratr|za svého bratra',
    'Patriotismus',
    'Zvýšení|ochrany|hranic',
    'Podpora|národní|kultury',
    'Tuzemské|rekreační|poukazy',
  ],
  teokrati: [
    'Náboženská|pouť',
    'Pochod|pro život',
    'Požehnání',
    'Farářova|domluva',
    'Nemanželské|dítě',
    'Zpřísnění|potratové|politiky',
    'Daňové úlevy|pro manžele|s dětmi',
    'Rekonstrukce|kostelů',
  ],
  umierneni: [
    'Reklamní|předměty',
    'Reklama|na autobusech',
    'Nečekaná|událost',
    'Neplánované|výdaje',
    'Nevolič',
    'Reforma|školského|systému',
    'Podpora|mládežnických|spolků',
    'Přístup rodičů|k dětem|v nemocnici',
  ],
  humanisti: [
    'Duhový Pride',
    'Více žen|v politice',
    'Profil|na TikToku',
    'Protest|studentů',
    'Cancel culture',
    'Odluka církve|od státu',
    'Registrovaná|partnerství',
    'Rušení|honiteb',
  ],
  futuristi: [
    'Projev|na konferenci',
    'Úklid v přírodě',
    'Meme',
    'Klimatická|stávka',
    'Diskuse|s vědci',
    'Závazek|klimatické|neutrality',
    'Legalizace|eutanazie',
    'Dotace|na ekologické|technologie',
  ],
});

export const FACES_CS: FaceTexts = {
  titles: TITLES,
  activity: 'Aktivita',
  promise: 'Slib',
  opposition: {
    label: 'Opoziční|aktivita',
    kritika: {
      title: 'Konstruktivní|kritika',
      text: 'Odstraň <r>1 poslance</r> z libovolného připravovaného slibu podle svého výběru.|Pokud všechny další opoziční strany (aspoň 1) zvolí <i>Konstruktivní kritiku</i>, získej <y>1 bod</y> za každého svého poslance na této aktivitě.',
    },
    antikampan: {
      title: 'Antikampaň',
      text: 'Získej <y>1 bod</y> za každého poslance ostatních opozičních hráčů, kteří hrají <i>Konstruktivní kritiku</i>.|Pokud <i>Antikampaň</i> nehraje nikdo další, získej <y>1 bod</y> za každého svého poslance na této aktivitě.',
    },
  },
  yes: 'Ano',
  no: 'Ne',
  helper: {
    title: 'Předvolební|období',
    text: [
      ['<b>Aktivity na tahu:</b>', '1.  Zahraj 1 kartu z ruky', '2.  Lízni si kartu do ruky'],
      ['<b>Získej voliče</b> = <i>umísti figurku na prázdné políčko ve svém politickém spektru</i>'],
      ['<b>Přesvědč voliče</b> = <i>nahraď figurku jiného hráče ve svém spektru svou figurkou</i>'],
      ['<b>Předvolební období končí položením 15. voliče na hrací plánek.</b>'],
    ],
  },
  board: {
    K: ['Konzervativní směr', '(zachování tradičních hodnot)'],
    P: ['Progresivní směr', '(vývoj hodnot)'],
    L: ['Levicový směr', '(rovnost společnosti)'],
    R: ['Pravicový směr', '(svoboda jednotlivce)'],
  },
  goal: {
    seats: 'Získej 1 politický bod za každého svého zvoleného poslance.',
    own: 'Získej N politických bodů za každého svého poslance, který se podílel na přípravě tvého splněného slibu (N je hodnota slibu).',
    gain: 'Získej N politických bodů za každý splněný {dirs} slib jiných stran, který podpořil tvůj hlas (N je hodnota slibu).',
    lose: 'Ztrať N politických bodů za každý splněný {dirs} slib jiných stran, který podpořil tvůj hlas (N je hodnota slibu).',
    or: ' nebo ',
    dirs: { L: 'levicový', R: 'pravicový', K: 'konzervativní', P: 'progresivní', CE: '', US: '' },
    axes: { K: 'Konzervativní směr', P: 'Progresivní směr', L: 'Levicový směr', R: 'Pravicový směr' },
  },
  quotes: '„“',
  people: {
    'CE-K': {
      name: 'Milan Rastislav Štefánik',
      post: 'Ministr války ČSR',
      quote:
        'Demokracie, to znamená myslet dřív, než jednáš, zda nepoškozuješ bližního, rodinu, národ, společnost. To znamená ovládnout své vášně, nemluvit, ale problémy řešit.',
    },
    'CE-P': {
      name: 'Tomáš Garrigue Masaryk',
      post: 'Prezident ČSR',
      quote:
        'Demokracie není jen formou státu, není jen tím, co je napsáno v ústavách; demokracie je názor na život, spočívá na důvěře v lidi, v lidskost a v lidství, a není důvěry bez lásky, není lásky bez důvěry.',
    },
    'L-K': {
      name: 'Michal Kováč',
      post: 'Prezident SR',
      quote:
        'Prezident setrvá ve službě národu, občanům republiky až do konce. Zůstane věrný slibu, že bude dbát o blaho slovenského národa, národnostních menšin a etnických skupin, že bude zachovávat a hájit ústavu a ostatní zákony.',
    },
    'L-P': {
      name: 'Zuzana Čaputová',
      post: 'Prezidentka SR',
      quote:
        'Naším přirozeným a k životu potřebným tmelem musí zůstat solidarita, snášenlivost, spravedlnost a odpovědnost. Za sebe, svou komunitu, za Slovensko.',
    },
    'L-US': {
      name: 'Alexander Dubček',
      post: 'První tajemník ÚV KSČ',
      quote:
        'Myslím, že význam jistého zaměstnání chápe každý člověk, pokud se nenarodil velmi bohatý. Zaměstnání zajišťuje obživu. Svoboda ztrácí význam, když člověk nemá základní prostředky k jejímu uplatnění.',
    },
    'R-K': {
      name: 'Pavol Hrušovský',
      post: 'Předseda parlamentu SR',
      quote:
        'Dnes už máme povinnost začít tvořit. Tvořit obraz toho, co je vepsáno hluboko v nás, v našich předcích, naší zemi. A na tomto základě sebevědomě představit Slovensko jako zemi připravenou ovlivňovat vývoj Evropy a dění ve světě.',
    },
    'R-P': {
      name: 'Iveta Radičová',
      post: 'Premiérka SR',
      quote:
        'Žádná vláda nemůže být důvěryhodná, když nepomáhá řešit krizi morálky a když ani politici nedodržují pravidla. Naši politici budou pravidla dodržovat. Důvěra je totiž v první řadě věcí morálky, která se pak promítá i do fungování ekonomiky.',
    },
    'R-US': {
      name: 'Mikuláš Dzurinda',
      post: 'Premiér SR',
      quote:
        'Přál bych všem ten skvělý pocit radosti a hrdosti, když ve světě potkáte našeho úspěšného manažera, vědce, umělce, sportovce. Člověk si naplno uvědomí, jaký kapitál je v našich lidech a že ho nemáme právo promarnit.',
    },
  },
};
