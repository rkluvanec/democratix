import type { Dict } from '../text';

/** The model game: its steps, the explanations of the rivals' moves and the advice. */
export const TUTORIAL_CS: Dict = {
  // Frame
  'Sleduj zvýraznený riadok.': 'Sleduj zvýrazněný řádek.',
  Znova: 'Znovu',
  'Založiť hru': 'Založit hru',
  'Zmeniť rolu': 'Změnit roli',
  Ďalej: 'Dále',
  'Urob to za mňa': 'Udělej to za mě',
  Kapitola: 'Kapitola',
  'Sprievodca tutoriálom': 'Průvodce tutoriálem',
  Rada: 'Rada',
  Skryť: 'Skrýt',
  Ukončiť: 'Ukončit',
  'Ukončiť tutoriál': 'Ukončit tutoriál',
  'Otoč telefón na výšku': 'Otoč telefon na výšku',
  'Na šírku sa sprievodca a herný stôl vedľa seba nezmestia.': 'Na šířku se průvodce a herní stůl vedle sebe nevejdou.',
  'Tvoja cieľová karta': 'Tvoje cílová karta',

  // Figures
  'Jediná Kritika: bez bodov.': 'Jediná Kritika: bez bodů.',
  'Odstráni 1 poslanca zo sľubu.': 'Odstraní 1 poslance ze slibu.',
  'Všetci hrajú Kritiku: každý má bod za svojho poslanca na karte.': 'Všichni hrají Kritiku: každý má bod za každého svého poslance na kartě.',
  'Každý odstráni 1 poslanca.': 'Každý odstraní 1 poslance.',
  'Jediná Antikampaň: bod za každého svojho poslanca na karte.': 'Jediná Antikampaň: bod za každého svého poslance na kartě.',
  'Antikampaň berie body za poslancov na všetkých kartách.': 'Antikampaň bere body za poslance na všech kartách.',
  'Kritika je bez bodov, iba odstráni 1 poslanca.': 'Kritika je bez bodů, jen odstraní 1 poslance.',
  'Antikampane sa navzájom zrušia: bez bodov.': 'Antikampaně se navzájem zruší: bez bodů.',
  'Každá Antikampaň má body iba za poslancov na Kritike.': 'Každá Antikampaň má body jen za poslance na Kritice.',
  Voliči: 'Voliči',
  'Presvedč 1 cudzieho voliča': 'Přesvědč 1 cizího voliče',
  'Presvedč 2 cudzích voličov': 'Přesvědč 2 cizí voliče',
  'Odstráň z plánika 1 voliča': 'Odstraň z plánku 1 voliče',
  'Silnejší súper odstráni 2 svojich voličov': 'Silnější soupeř odstraní 2 své voliče',
  'Obmedzenie súpera': 'Omezení soupeře',
  'V najbližšom ťahu nesmie hrať sľub': 'V příštím tahu nesmí hrát slib',
  'V najbližšom ťahu smie hrať iba sľub': 'V příštím tahu smí hrát jen slib',
  'Na konci ťahu si nepotiahne kartu': 'Na konci tahu si nelízne kartu',
  'Príde o 1 kartu z ruky': 'Přijde o 1 kartu z ruky',
  'Tvoje karty': 'Tvoje karty',
  'Potiahni si 2 karty': 'Lízni si 2 karty',
  'Nájdi si v balíčku ľubovoľnú kartu': 'Najdi si v balíčku libovolnou kartu',
  'Vráť si kartu z odhodených': 'Vrať si kartu z odhozených',
  'Pozri a zoraď 5 vrchných kariet balíčka': 'Podívej se na 5 vrchních karet balíčku a seřaď je',
  'Poradie a opakovanie': 'Pořadí a opakování',
  'Otoč poradie hry': 'Otoč pořadí hry',
  'Urči, kto je na ťahu po tebe': 'Urči, kdo je na tahu po tobě',
  'Zopakuj poslednú aktivitu vybraného hráča': 'Zopakuj poslední aktivitu vybraného hráče',

  // Chapters
  Strany: 'Strany',
  Kampaň: 'Kampaň',
  'Voľby a body': 'Volby a body',
  Koalícia: 'Koalice',
  'Vláda: koalícia': 'Vláda: koalice',
  'Vláda: opozícia': 'Vláda: opozice',
  'Dohraj hru': 'Dohraj hru',

  // Parts of sentences
  tvoj: 'tvůj',
  tvojho: 'tvého',
  Luciin: 'Luciin',
  Luciinho: 'Luciina',
  Štefanov: 'Štefanův',
  Štefanovho: 'Štefanova',
  Ninin: 'Ninin',
  Nininho: 'Ninina',
  '{n} {n|bod|body|bodov}': '{n} {n|bod|body|bodů}',
  '({n} z {value}, pripravený)': '({n} z {value}, připravený)',
  '({n} z {value})': '({n} z {value})',
  '{a} {b}': '{a} {b}',
  '{who} {what}': '{who} {what}',
  '{i}. {card}': '{i}. {card}',

  // What the rivals do and why
  'ponúka poslanca na {whose} sľub {card}.': 'nabízí poslance na {whose} slib {card}.',
  'pridáva poslanca na sľub {card} {state}.': 'přidává poslance na slib {card} {state}.',
  'Keď prejde, získa body aj táto strana.': 'Když projde, získá body i tato strana.',
  'Pomáha tak partnerovi.': 'Pomáhá tak partnerovi.',
  'Za pomoc môže čakať protislužbu.': 'Za pomoc může čekat protislužbu.',
  'berie späť poslanca zo sľubu {card}.': 'bere zpět poslance ze slibu {card}.',
  'prijíma {whose} poslanca na sľub {card} {state}.': 'přijímá {whose} poslance na slib {card} {state}.',
  'odmieta {whose} poslanca na sľube {card}. Znova sa dá ponúknuť až o rok.': 'odmítá {whose} poslance na slibu {card}. Znovu se dá nabídnout až za rok.',
  'odmieta {whose} poslanca na sľube {card}.': 'odmítá {whose} poslance na slibu {card}.',
  'kladie {n} {n|poslanca|poslancov} na kartu opozície. Ktorá to je, sa ukáže až na brífingu.':
    'klade {n} {n|poslance|poslance|poslanců} na kartu opozice. Která to je, se ukáže až na brífinku.',
  'berie späť poslancov z karty opozície.': 'bere zpět poslance z karty opozice.',
  'odstraňuje {whose} poslanca zo sľubu {card}.': 'odstraňuje {whose} poslance ze slibu {card}.',
  'odstraňuje {whose} poslanca z tvojho sľubu {card}.': 'odstraňuje {whose} poslance z tvého slibu {card}.',
  'odstraňuje {whose} poslanca zo {owner} sľubu {card}.': 'odstraňuje {whose} poslance ze {owner} slibu {card}.',
  'odstraňuje {whose} poslanca z {owner} sľubu {card}.': 'odstraňuje {whose} poslance z {owner} slibu {card}.',
  'Bol pripravený, ale tento rok sa o ňom hlasovať nebude.': 'Byl připravený, ale letos se o něm hlasovat nebude.',
  'nikoho neodstraňuje.': 'nikoho neodstraňuje.',
  'dáva na hlasovanie jediný pripravený sľub: {card}.': 'dává k hlasování jediný připravený slib: {card}.',
  'určuje poradie: {cards}.': 'určuje pořadí: {cards}.',
  'vlastné sľuby sú už splnené alebo pripravené': 'vlastní sliby už jsou splněné nebo připravené',
  'všetci poslanci tejto strany už pracujú': 'všichni poslanci této strany už pracují',
  'zvyšné vlastné sľuby sa už do konca hry nedajú stihnúť': 'zbylé vlastní sliby se už do konce hry nedají stihnout',
  'zvyšné vlastné sľuby by teraz v parlamente nezískali väčšinu': 'zbylé vlastní sliby by teď v parlamentu nezískaly většinu',
  'Tento rok nikoho nepridáva: {why}.': 'Tento rok nikoho nepřidává: {why}.',
  'Tento rok nikoho nepridáva.': 'Tento rok nikoho nepřidává.',
  'hrá Kritiku: +{n} b. Kritici sa zhodli, každý má bod za svojho poslanca na karte.':
    'hraje Kritiku: +{n} b. Kritici se shodli, každý má bod za každého svého poslance na kartě.',
  'hrá Kritiku bez bodov: body z nej berie Antikampaň.': 'hraje Kritiku bez bodů: body z ní bere Antikampaň.',
  'hrá Kritiku bez bodov: osamotená Kritika ich neprináša.': 'hraje Kritiku bez bodů: osamocená Kritika je nepřináší.',
  'hrá Antikampaň: +{n} b. Nie je jediná, ráta sa jej preto iba Kritika.': 'hraje Antikampaň: +{n} b. Není jediná, počítá se jí proto jen Kritika.',
  'hrá Antikampaň bez bodov: Antikampane sa navzájom zrušili.': 'hraje Antikampaň bez bodů: Antikampaně se navzájem zrušily.',
  'hrá Antikampaň: +{n} b. Má bod za každého poslanca na všetkých kartách opozície.':
    'hraje Antikampaň: +{n} b. Má bod za každého poslance na všech kartách opozice.',
  'hrá Antikampaň: +{n} b. Má bod za každého poslanca na svojej karte.': 'hraje Antikampaň: +{n} b. Má bod za každého poslance na své kartě.',
  'je to vlastný sľub': 'je to vlastní slib',
  'má tento smer v cieli': 'má tento směr v cíli',
  'podporuje partnera z koalície': 'podporuje partnera z koalice',
  'podporuje jeho majiteľa': 'podporuje majitele slibu',
  'sľub je proti cieľu tejto strany': 'slib je proti cíli této strany',
  'tejto strane sľub body nedáva': 'této straně slib body nedává',
  'majiteľ sľubu by získal viac': 'majitel slibu by získal víc',
  '{who} hlasuje ÁNO: {why}': '{who} hlasuje ANO: {why}',
  '{who} hlasuje NIE: {why}': '{who} hlasuje NE: {why}',
  '{said} (+{n} b.).': '{said} (+{n} b.).',
  '{said} (−{n} b.).': '{said} (−{n} b.).',
  '{said}.': '{said}.',

  // Your vote and its result
  Ľavicový: 'Levicový',
  Pravicový: 'Pravicový',
  Konzervatívny: 'Konzervativní',
  Progresívny: 'Progresivní',
  Sivý: 'Šedý',
  'Hlasovanie: {card}': 'Hlasování: {card}',
  'Tvoj vlastný sľub. Ak prejde, získaš {gain} b.: hodnota {value} × {mps}.': 'Tvůj vlastní slib. Když projde, získáš {gain} b.: hodnota {value} × {mps}.',
  'Hlasuj ÁNO.': 'Hlasuj ANO.',
  'Hlasuj NIE.': 'Hlasuj NE.',
  'Hlasuj podľa seba.': 'Hlasuj podle sebe.',
  '{dir} sľub je v tvojom cieli. Ak hlasuješ ÁNO a sľub prejde, získaš {value} b. {who} získa {gain} b.':
    '{dir} slib je v tvém cíli. Když hlasuješ ANO a slib projde, získáš {value} b. {who} získá {gain} b.',
  '{dir} sľub je proti tvojmu cieľu. Hlas ÁNO ťa pri schválení stojí {value} b. Hlas NIE ťa nestojí nič, ani keď sľub prejde.':
    '{dir} slib je proti tvému cíli. Hlas ANO tě při schválení stojí {value} b. Hlas NE tě nestojí nic, ani když slib projde.',
  'Sivý sľub ti body nedá ani nevezme. Tvoje ÁNO pomôže iba majiteľovi ({who}).': 'Šedý slib ti body nedá ani nevezme. Tvoje ANO pomůže jen majiteli ({who}).',
  'Partnerovi z koalície sa oplatí pomôcť, vráti ti to pri tvojich sľuboch.': 'Partnerovi z koalice se vyplatí pomoct, vrátí ti to u tvých slibů.',
  'Za taký hlas si v online hre vypýtaj v chate protislužbu, ešte pred hlasovaním.':
    'Za takový hlas si v online hře řekni v chatu o protislužbu, ještě před hlasováním.',
  'Získavaš {points} za vlastný splnený sľub.': 'Získáváš {points} za vlastní splněný slib.',
  'Získavaš {points}: tvoje ÁNO za sľub v tvojom smere.': 'Získáváš {points}: tvoje ANO pro slib v tvém směru.',
  'Strácaš {points}: tvoje ÁNO za sľub proti tvojmu cieľu.': 'Ztrácíš {points}: tvoje ANO pro slib proti tvému cíli.',
  'Sľub prešiel, tvoje body sa nemenia.': 'Slib prošel, tvoje body se nemění.',
  'Sľub neprešiel, tvoje body sa nemenia.': 'Slib neprošel, tvoje body se nemění.',

  // Limits of the model game
  'V ukážke teraz zahraj kartu {card}.': 'V ukázce teď zahraj kartu {card}.',
  'V ukážke vyber hráča {who}.': 'V ukázce vyber hráče {who}.',
  'Najprv hlasuj kartou ÁNO alebo NIE.': 'Nejdřív hlasuj kartou ANO nebo NE.',
  'Pokračuj tlačidlom Ďalej.': 'Pokračuj tlačítkem Dále.',

  // Chapter 1: parties
  'Vitaj v Democratixe': 'Vítej v Democratixu',
  'Vedieš politickú stranu. Vyhráva strana s najviac politickými bodmi.': 'Vedeš politickou stranu. Vyhrává strana s nejvíce politickými body.',
  'Hra má dve časti: predvolebnú kampaň a vládne obdobie. Začneme kampaňou, k vláde sa dostaneme až po voľbách.':
    'Hra má dvě části: předvolební kampaň a vládní období. Začneme kampaní, k vládě se dostaneme až po volbách.',
  'Toto je ukážková hra proti 3 ľahkým súperom. Čas tu nebeží a nič nepokazíš.': 'Toto je ukázková hra proti 3 lehkým soupeřům. Čas tu neběží a nic nepokazíš.',
  'Žreb 1: ekonomická orientácia': 'Los 1: ekonomická orientace',
  'Každá strana si najprv vyžrebuje ekonomickú orientáciu: ľavicu (červená), stred (sivá) alebo pravicu (zelená).':
    'Každá strana si nejdřív vylosuje ekonomickou orientaci: levici (červená), střed (šedá) nebo pravici (zelená).',
  'Tebe pripadli Individualisti, teda pravica.': 'Tobě připadli Individualisté, tedy pravice.',
  'Žreb 2: spoločenská orientácia': 'Los 2: společenská orientace',
  'Potom spoločenskú: konzervatívnu (modrá), umiernenú (sivá) alebo progresívnu (žltá).':
    'Potom společenskou: konzervativní (modrá), umírněnou (šedá) nebo progresivní (žlutá).',
  'Tebe pripadli Humanisti, teda progresívny smer. Dve strany nikdy nemajú rovnakú kombináciu farieb.':
    'Tobě připadli Humanisté, tedy progresivní směr. Dvě strany nikdy nemají stejnou kombinaci barev.',
  'Tvoja strana: Progresívna pravica': 'Tvoje strana: Progresivní pravice',
  'Z oboch orientácií vznikne strana. Od každej dostaneš balíček 8 kariet, spolu 16.':
    'Z obou orientací vznikne strana. Od každé dostaneš balíček 8 karet, celkem 16.',
  'Mriežka ukazuje, kde na plániku získavaš voličov. Znamienka + a − aj zvyšok cieľovej karty si vysvetlíme až po voľbách.':
    'Mřížka ukazuje, kde na plánku získáváš voliče. Znaménka + a − i zbytek cílové karty si vysvětlíme až po volbách.',
  'Keď hrajú iba traja, každý si pridá ešte tretí balíček.': 'Když hrají jen tři, každý si přidá ještě třetí balíček.',
  Súperi: 'Soupeři',
  'Lucia má s tebou spoločnú pravicu. Nina má spoločný progresívny smer, ale opačnú ekonomiku. Štefan ide v spoločenských otázkach proti tebe.':
    'Lucia má s tebou společnou pravici. Nina má společný progresivní směr, ale opačnou ekonomiku. Štefan jde ve společenských otázkách proti tobě.',
  'Porovnaj si mriežky: najviac spoločných políčok má s tebou Lucia, najmenej Štefan.':
    'Porovnej si mřížky: nejvíc společných políček má s tebou Lucia, nejméně Štefan.',
  'Kliknutím na stranu si pozrieš jej karty.': 'Kliknutím na stranu si prohlédneš její karty.',

  // Chapter 2: campaign
  'O čo ide v kampani': 'O co jde v kampani',
  'V kampani ide o jediné: získať čo najviac voličov.': 'V kampani jde o jediné: získat co nejvíc voličů.',
  'Každý tvoj volič sa po voľbách zmení na poslanca a za každého poslanca má tvoja strana 1 bod.':
    'Každý tvůj volič se po volbách změní na poslance a za každého poslance má tvoje strana 1 bod.',
  'Tvoje spektrum': 'Tvoje spektrum',
  'Voličov získavaš iba na 15 políčkach svojho spektra, teda v rohu medzi pravicou a progresívnym smerom.':
    'Voliče získáváš jen na 15 políčkách svého spektra, tedy v rohu mezi pravicí a progresivním směrem.',
  'Stredové políčko patrí všetkým. Spektrá strán sa prekrývajú, o spoločné políčka sa bojuje.':
    'Středové políčko patří všem. Spektra stran se překrývají, o společná políčka se bojuje.',
  'Každé políčko je jeden volič. Kampaň sa končí, keď je na plániku 15 voličov.': 'Každé políčko je jeden volič. Kampaň končí, když je na plánku 15 voličů.',
  'Stmavené políčka do tvojho spektra nepatria.': 'Ztmavená políčka do tvého spektra nepatří.',
  'Strany na jednom mieste': 'Strany na jednom místě',
  'Tu vidíš, kto má koľko voličov. Zvýraznená je strana na ťahu, teraz si to ty.':
    'Tady vidíš, kdo má kolik voličů. Zvýrazněná je strana na tahu, teď jsi to ty.',
  'Počet kariet v ruke, vyložené sľuby aj obmedzenia strán nájdeš tiež tu. Na telefóne na strany ťukni.':
    'Počet karet v ruce, vyložené sliby i omezení stran najdeš také tady. Na telefonu na strany klepni.',
  'V ruke máš 4 karty. Na ťahu zahráš jednu a na konci ťahu si jednu potiahneš.':
    'V ruce máš 4 karty. Ve svém tahu zahraješ jednu a na konci tahu si jednu lízneš.',
  'Sľuby majú vľavo hore číslo. Ostatné karty sú aktivity.': 'Sliby mají vlevo nahoře číslo. Ostatní karty jsou aktivity.',
  'Odhodiť kartu smieš, iba ak sa žiadna z ruky nedá zahrať.': 'Odhodit kartu smíš, jen když se žádná z ruky nedá zahrát.',
  'Karta sľubu': 'Karta slibu',
  'Sľuby sú hlavný zdroj voličov. Zahraný sľub ostane vyložený pred tebou.': 'Sliby jsou hlavní zdroj voličů. Zahraný slib zůstane vyložený před tebou.',
  'Číslo je jeho hodnota. Sľub s hodnotou 3 ti dá 2 voličov, s hodnotou 2 jedného a s hodnotou 1 žiadneho.':
    'Číslo je jeho hodnota. Slib s hodnotou 3 ti dá 2 voliče, s hodnotou 2 jednoho a s hodnotou 1 žádného.',
  'Vykladaj ich bez obáv: za nesplnený sľub nie je žiadny trest.': 'Vykládej je bez obav: za nesplněný slib není žádný trest.',
  'Tvoj prvý ťah': 'Tvůj první tah',
  'Klikni na sľub a potom na 2 voľné políčka. Vyber si ktorékoľvek zo svojho spektra, všetky sú vyznačené.':
    'Klikni na slib a potom na 2 volná políčka. Vyber si kterákoli ze svého spektra, všechna jsou vyznačená.',
  'Na spoločných políčkach ti súperi môžu voličov neskôr zobrať. Ako sa to robí, uvidíš o chvíľu.':
    'Na společných políčkách ti soupeři můžou voliče později vzít. Jak se to dělá, uvidíš za chvíli.',
  'Zahraj {card} a umiestni 2 voličov.': 'Zahraj {card} a umísti 2 voliče.',
  'Prví voliči': 'První voliči',
  'Na plániku máš 2 voličov, sľub leží pri tvojej strane a z balíčka ti pribudla nová karta.':
    'Na plánku máš 2 voliče, slib leží u tvojí strany a z balíčku ti přibyla nová karta.',
  'Teraz idú súperi. Hrá sa po poradí v zozname strán.': 'Teď jsou na řadě soupeři. Hraje se podle pořadí v seznamu stran.',
  'Lucia hrá sľub': 'Lucia hraje slib',
  'Kartu, ktorú zahrá súper, vždy uvidíš zväčšenú. Lucia vykladá veľký sľub a získava 2 voličov.':
    'Kartu, kterou zahraje soupeř, vždy uvidíš zvětšenou. Lucia vykládá velký slib a získává 2 voliče.',
  'Umiestňuje ich na pravú stranu plánika, kde sa vaše spektrá prekrývajú.': 'Umisťuje je na pravou stranu plánku, kde se vaše spektra překrývají.',
  'Štefan hrá sľub': 'Štefan hraje slib',
  'Aj Štefan začína sľubom s hodnotou 3 a získava 2 voličov. Na začiatku kampane je to najrýchlejšia cesta k voličom.':
    'I Štefan začíná slibem s hodnotou 3 a získává 2 voliče. Na začátku kampaně je to nejrychlejší cesta k voličům.',
  'Všetky ťahy si môžeš znova prečítať v časti Priebeh hry.': 'Všechny tahy si můžeš znovu přečíst v části Průběh hry.',
  'Nina ti berie voliča': 'Nina ti bere voliče',
  'Toto je aktivita: Nina presviedča tvojho voliča a jeho figúrku nahrádza svojou.':
    'Toto je aktivita: Nina přesvědčuje tvého voliče a jeho figurku nahrazuje svou.',
  'Môže to urobiť iba na políčku zo svojho spektra. Voliči tam, kam súperi nedosiahnu, sú v bezpečí.':
    'Může to udělat jen na políčku ze svého spektra. Voliči tam, kam soupeři nedosáhnou, jsou v bezpečí.',
  'Nina berie voliča Lucii': 'Nina bere voliče Lucii',
  'Toto je aktivita: Nina presviedča Luciinho voliča a jeho figúrku nahrádza svojou.':
    'Toto je aktivita: Nina přesvědčuje Luciina voliče a jeho figurku nahrazuje svou.',
  'Môže to urobiť iba na políčku zo svojho spektra. Na tvojich voličov nedosiahne, preto sú pred ňou v bezpečí.':
    'Může to udělat jen na políčku ze svého spektra. Na tvoje voliče nedosáhne, proto jsou před ní v bezpečí.',
  'Teraz presviedčaš ty': 'Teď přesvědčuješ ty',
  'Presviedčať vieš aj ty. Oplatí sa brať silnejšiemu súperovi a na políčkach, z ktorých ti voliča ťažko vezmú späť.':
    'Přesvědčovat umíš i ty. Vyplatí se brát silnějšímu soupeři a na políčkách, ze kterých ti voliče těžko vezmou zpět.',
  'Počet voličov na plániku sa presviedčaním nemení.': 'Počet voličů na plánku se přesvědčováním nemění.',
  'Zahraj {card} a vyber 2 cudzích voličov.': 'Zahraj {card} a vyber 2 cizí voliče.',
  'Lucia hrá malý sľub': 'Lucia hraje malý slib',
  'Sľub s hodnotou 1 nedáva žiadneho voliča. Načo je dobrý, uvidíš po voľbách.': 'Slib s hodnotou 1 nedává žádného voliče. K čemu je dobrý, uvidíš po volbách.',
  'Lucia tak odkladá veľký sľub na neskôr a na plániku sa teraz nič nemení.': 'Lucia tak odkládá velký slib na později a na plánku se teď nic nemění.',
  'Štefan ťa obmedzuje': 'Štefan tě omezuje',
  'Niektoré aktivity brzdia súperov. V najbližšom ťahu nesmieš hrať sľub.': 'Některé aktivity brzdí soupeře. V příštím tahu nesmíš hrát slib.',
  'Obmedzenie platí iba na jeden ťah a vidíš ho aj pri svojej strane.': 'Omezení platí jen na jeden tah a vidíš ho i u své strany.',
  'Nina hrá sľub': 'Nina hraje slib',
  'Nina získava ďalších 2 voličov. Dáva ich na ľavú stranu plánika, mimo tvojho spektra, takže jej ich nevieš zobrať.':
    'Nina získává další 2 voliče. Dává je na levou stranu plánku, mimo tvoje spektrum, takže jí je nemůžeš vzít.',
  'Na ťahu si zasa ty, ale bez sľubov.': 'Na tahu jsi zase ty, ale bez slibů.',
  'Čo všetko vedia aktivity': 'Co všechno umějí aktivity',
  'Každý balíček má 2 presviedčacie karty a 3 špeciálne. Toto sú všetky účinky v hre.':
    'Každý balíček má 2 přesvědčovací karty a 3 speciální. Toto jsou všechny účinky ve hře.',
  'Text účinku je vždy priamo na karte. Kliknutím kedykoľvek kartu zväčšíš.': 'Text účinku je vždy přímo na kartě. Kliknutím kdykoli kartu zvětšíš.',
  'Zablokuj súpera': 'Zablokuj soupeře',
  'Investigatívny novinár zakáže vybranej strane zahrať v jej najbližšom ťahu sľub. Bez sľubu sa noví voliči získavajú ťažko, preto to zabolí.':
    'Investigativní novinář zakáže vybrané straně zahrát v jejím příštím tahu slib. Bez slibu se noví voliči získávají těžko, proto to zabolí.',
  'Zahraj Investigatívneho novinára a vyber Ninu.': 'Zahraj Investigativního novináře a vyber Ninu.',
  'Lucia hrá ďalší veľký sľub': 'Lucia hraje další velký slib',
  'Lucia získava 2 voličov. Dáva ich hore, kam tvoje spektrum nesiaha, takže jej ich nevieš zobrať.':
    'Lucia získává 2 voliče. Dává je nahoru, kam tvoje spektrum nesahá, takže jí je nemůžeš vzít.',
  'Štefan hrá malý sľub': 'Štefan hraje malý slib',
  'Sľub s hodnotou 1 voliča nedáva. Veľký sľub si Štefan necháva na ďalší ťah.': 'Slib s hodnotou 1 voliče nedává. Velký slib si Štefan nechává na další tah.',
  'Nina vracia úder': 'Nina vrací úder',
  'Nina pre tvoju kartu nesmie hrať sľub, a tak hrá aktivitu. Obmedzuje ňou teba: v najbližšom ťahu smieš hrať iba sľub.':
    'Nina kvůli tvé kartě nesmí hrát slib, a tak hraje aktivitu. Omezuje jí tebe: v příštím tahu smíš hrát jen slib.',
  'Tebe to teraz neprekáža, sľub v ruke máš. Horšie by bolo, keby ti ostali samé aktivity.':
    'Tobě to teď nevadí, slib v ruce máš. Horší by bylo, kdyby ti zůstaly samé aktivity.',
  'Stredný sľub': 'Střední slib',
  'Sľub s hodnotou 2 ti dá 1 voliča. Vyber mu políčko, kam dosiahne čo najmenej súperov.':
    'Slib s hodnotou 2 ti dá 1 voliče. Vyber mu políčko, kam dosáhne co nejméně soupeřů.',
  'V online hre máš na ťah 60 sekúnd. Kto nestihne, príde o náhodnú kartu z ruky.':
    'V online hře máš na tah 60 sekund. Kdo to nestihne, přijde o náhodnou kartu z ruky.',
  'Zahraj {card} a umiestni 1 voliča.': 'Zahraj {card} a umísti 1 voliče.',
  'Lucia hrá stredný sľub': 'Lucia hraje střední slib',
  'Sľub s hodnotou 2 dáva 1 voliča. Na plániku ich je už 12, kampaň sa blíži ku koncu.':
    'Slib s hodnotou 2 dává 1 voliče. Na plánku jich je už 12, kampaň se blíží ke konci.',
  'Štefan hrá veľký sľub': 'Štefan hraje velký slib',
  'Štefan získava 2 voličov a na plániku ich je 14. Pätnásty kampaň okamžite ukončí.':
    'Štefan získává 2 voliče a na plánku jich je 14. Patnáctý kampaň okamžitě ukončí.',
  'Kto by mal vtedy získať dvoch voličov, položí už iba jedného.': 'Kdo by měl v tu chvíli získat dva voliče, položí už jen jednoho.',
  'Nina hrá malý sľub': 'Nina hraje malý slib',
  'Nina voliča nezískava, posledné miesto na plániku tak ostáva tebe.': 'Nina voliče nezískává, poslední místo na plánku tak zůstává tobě.',
  'Keby sa všetky sľuby minuli skôr, než je plánik plný, každá strana by na konci svojho ťahu dostala jedného voliča zadarmo.':
    'Kdyby všechny sliby došly dřív, než je plánek plný, každá strana by na konci svého tahu dostala jednoho voliče zadarmo.',
  'Posledný ťah kampane': 'Poslední tah kampaně',
  'Tentoraz môžeš kampaň ukončiť ty. Sľub s hodnotou 3 by ti dal 2 voličov, na plánik sa však zmestí už iba jeden.':
    'Tentokrát můžeš kampaň ukončit ty. Slib s hodnotou 3 by ti dal 2 voliče, na plánek se ale vejde už jen jeden.',
  'Zahraj {card} a umiestni posledného voliča.': 'Zahraj {card} a umísti posledního voliče.',

  // Chapter 3: election and points
  'Výsledky volieb': 'Výsledky voleb',
  'Voliči sa zmenili na poslancov. Tvoja strana ich má {n}, a teda má aj {points}.':
    'Voliči se změnili na poslance. Tvoje strana jich má {n}, a tedy má i {points}.',
  'Pri rovnosti je vyššie strana s menším počtom sľubov. Strana bez jediného poslanca z hry vypadáva.':
    'Při rovnosti je výš strana s menším počtem slibů. Strana bez jediného poslance ze hry vypadává.',
  'Teraz prídu na rad sľuby': 'Teď přijdou na řadu sliby',
  'Po kampani sa 4 roky vládne. Strany plnia sľuby, ktoré v kampani vyložili, a získavajú za ne ďalšie body.':
    'Po kampani se 4 roky vládne. Strany plní sliby, které v kampani vyložily, a získávají za ně další body.',
  'Sľub splníš tak, že ho tvoji poslanci pripravia a parlament ho schváli.': 'Slib splníš tak, že ho tvoji poslanci připraví a parlament ho schválí.',
  'Koľko bodov ti sľuby prinesú, ukazuje pravá časť tvojej cieľovej karty. Prejdeme si ju po riadkoch.':
    'Kolik bodů ti sliby přinesou, ukazuje pravá část tvé cílové karty. Projdeme si ji po řádcích.',
  'Body za vlastné sľuby': 'Body za vlastní sliby',
  'Keď parlament schváli tvoj sľub, získaš jeho hodnotu za každého svojho poslanca, ktorý ho pripravoval.':
    'Když parlament schválí tvůj slib, získáš jeho hodnotu za každého svého poslance, který ho připravoval.',
  'Príklad: sľub s hodnotou 3 a na ňom 3 tvoji poslanci, to je 9 bodov.': 'Příklad: slib s hodnotou 3 a na něm 3 tvoji poslanci, to je 9 bodů.',
  'Hodnota zároveň určuje, koľko poslancov treba. Sľub s hodnotou 1 preto pripraví jediný poslanec.':
    'Hodnota zároveň určuje, kolik poslanců je třeba. Slib s hodnotou 1 proto připraví jediný poslanec.',
  'Body za cudzie sľuby': 'Body za cizí sliby',
  'Ak hlasuješ ÁNO za cudzí pravicový alebo progresívny sľub a ten prejde, získaš jeho hodnotu.':
    'Když hlasuješ ANO pro cizí pravicový nebo progresivní slib a ten projde, získáš jeho hodnotu.',
  'Práve tieto dva smery ukazuje zelený a žltý štvorček pri tvojej strane.': 'Právě tyto dva směry ukazuje zelený a žlutý čtvereček u tvé strany.',
  'Pozor na sľuby proti tebe': 'Pozor na sliby proti tobě',
  'Ak hlasuješ ÁNO za ľavicový alebo konzervatívny sľub a ten prejde, jeho hodnotu stratíš.':
    'Když hlasuješ ANO pro levicový nebo konzervativní slib a ten projde, jeho hodnotu ztratíš.',
  'Pri hlase NIE nestrácaš nič. Sivé sľuby ti body nedajú ani nevezmú.': 'Při hlasu NE neztrácíš nic. Šedé sliby ti body nedají ani nevezmou.',

  // Chapter 4: coalition
  'Vládnuť budú strany, ktoré majú spolu väčšinu: aspoň 8 z 15 poslancov. Navrhuje sa od najsilnejšej strany.':
    'Vládnout budou strany, které mají dohromady většinu: aspoň 8 z 15 poslanců. Navrhuje se od nejsilnější strany.',
  'Každý navrhnutý partner musí súhlasiť, jedno NIE stačí na odmietnutie. Po 2 neúspešných kolách vytvoria koalíciu najsilnejšie strany.':
    'Každý navržený partner musí souhlasit, jedno NE stačí k odmítnutí. Po 2 neúspěšných kolech vytvoří koalici nejsilnější strany.',
  'Koalícia má dosť hlasov, aby si navzájom schválila sľuby.': 'Koalice má dost hlasů, aby si navzájem schválila sliby.',
  Opozícia: 'Opozice',
  'Kto sa do koalície nedostane, je v opozícii. Aj tak pripravuje sľuby a hlasuje, navyše má dve karty.':
    'Kdo se do koalice nedostane, je v opozici. I tak připravuje sliby a hlasuje, navíc má dvě karty.',
  'Antikampaň dáva bod za každého poslanca, ktorého na ňu strana položí, ak ju nezahrá aj niekto ďalší.':
    'Antikampaň dává bod za každého poslance, kterého na ni strana položí, pokud ji nezahraje i někdo další.',
  'Kritika odstráni poslanca zo sľubu súpera. Body dáva, iba keď ju zahrajú aspoň dve strany a nikto nezahrá Antikampaň.':
    'Kritika odstraní poslance ze slibu soupeře. Body dává, jen když ji zahrají aspoň dvě strany a nikdo nezahraje Antikampaň.',
  'Navrhni koalíciu': 'Navrhni koalici',
  'Partnera hľadaj medzi stranami s rovnakou farbou, ich sľuby prinášajú body aj tebe. S Luciou máš spoločnú pravicu a spolu máte {mps}.':
    'Partnera hledej mezi stranami se stejnou barvou, jejich sliby přinášejí body i tobě. S Lucií máš společnou pravici a dohromady máte {mps}.',
  'Premiér určuje poradie hlasovania o sľuboch. Nechaj túto výhodu svojej strane.': 'Premiér určuje pořadí hlasování o slibech. Nech tuto výhodu své straně.',
  'Zaškrtni Luciu, premiéra nechaj pri svojej strane a klikni na Navrhnúť.': 'Zaškrtni Lucii, premiéra nech u své strany a klikni na Navrhnout.',
  'V ukážke navrhni koalíciu s Luciou a premiérom z tvojej strany.': 'V ukázce navrhni koalici s Lucií a premiérem z tvé strany.',
  'Koalícia vznikla': 'Koalice vznikla',
  'Lucia zvažuje návrh': 'Lucia zvažuje návrh',
  'Lucia súhlasí: spolu máte väčšinu a pravicové sľuby prinášajú body obom stranám. Štefan a Nina sú v opozícii.':
    'Lucia souhlasí: dohromady máte většinu a pravicové sliby přinášejí body oběma stranám. Štefan a Nina jsou v opozici.',
  'Keď návrh dostaneš ty, odpovieš kartou ÁNO alebo NIE. V online hre sa vopred dohodnite v chate, komu čo podporíte.':
    'Když návrh dostaneš ty, odpovíš kartou ANO nebo NE. V online hře se předem domluvte v chatu, komu co podpoříte.',
  'Koalícia vznikne, až keď súhlasí každý navrhnutý partner.': 'Koalice vznikne, až když souhlasí každý navržený partner.',

  // Chapter 5: government in the coalition
  'Štyri roky vlády': 'Čtyři roky vlády',
  'Každý rok má štyri kroky: parlamentné výbory, tlačový brífing, poslanecké grémium a hlasovanie.':
    'Každý rok má čtyři kroky: parlamentní výbory, tiskový brífink, poslanecké grémium a hlasování.',
  'Každá strana má svoj riadok s vyloženými sľubmi. Prvý je ten tvoj.': 'Každá strana má svůj řádek s vyloženými sliby. První je ten tvůj.',
  'Krok 1: parlamentné výbory': 'Krok 1: parlamentní výbory',
  'Poslancov rozdeľuješ na sľuby. Sľub ide na hlasovanie, až keď je na ňom toľko poslancov, aká je jeho hodnota.':
    'Poslance rozděluješ na sliby. Slib jde k hlasování, až když je na něm tolik poslanců, jaká je jeho hodnota.',
  'Na jeden sľub pridáš najviac 1 poslanca za rok. Sľub s hodnotou 3 teda bez pomoci pripravuješ 3 roky.':
    'Na jeden slib přidáš nejvýš 1 poslance za rok. Slib s hodnotou 3 tedy bez pomoci připravuješ 3 roky.',
  'Tlačidlom − poslanca vezmeš späť.': 'Tlačítkem − poslance vezmeš zpět.',
  'Najprv stredný sľub': 'Nejdřív střední slib',
  'Na sľube s hodnotou 2 stačia dvaja poslanci. Jedného dáš ty a s druhým ti môže niekto pomôcť.':
    'Na slib s hodnotou 2 stačí dva poslanci. Jednoho dáš ty a s druhým ti může někdo pomoct.',
  'Klikni na + pri sľube {card}.': 'Klikni na + u slibu {card}.',
  'V ukážke pridaj poslanca na sľub {card}.': 'V ukázce přidej poslance na slib {card}.',
  'Mysli na ďalšie roky': 'Mysli na další roky',
  'Veľké sľuby treba začať pripravovať hneď, inak ich do konca 4. roka nestihneš. Tvoji 3 poslanci na sľube s hodnotou 3 prinesú 9 bodov.':
    'Velké sliby je třeba začít připravovat hned, jinak je do konce 4. roku nestihneš. Tvoji 3 poslanci na slibu s hodnotou 3 přinesou 9 bodů.',
  'Pridaj po 1 poslancovi na oba svoje sľuby s hodnotou 3.': 'Přidej po 1 poslanci na oba své sliby s hodnotou 3.',
  'V ukážke pridaj po 1 poslancovi na svoje sľuby s hodnotou 3.': 'V ukázce přidej po 1 poslanci na své sliby s hodnotou 3.',
  'Lucia ponúka pomoc': 'Lucia nabízí pomoc',
  'Cudzí poslanec môže prísť na tvoj sľub iba s tvojím súhlasom. Tento bude vďaka nemu hotový už tento rok.':
    'Cizí poslanec může přijít na tvůj slib jen s tvým souhlasem. Tento bude díky němu hotový už letos.',
  'Body za sľub máš len za svojich poslancov. Lucia pomáha, lebo pravicový sľub má v cieli tiež.':
    'Body za slib máš jen za své poslance. Lucia pomáhá, protože pravicový slib má v cíli také.',
  'Koho odmietneš, ten sa k tomuto sľubu môže prihlásiť znova až o rok.': 'Koho odmítneš, ten se k tomuto slibu může přihlásit znovu až za rok.',
  'Klikni na Prijať.': 'Klikni na Přijmout.',
  'Ponuka pomoci': 'Nabídka pomoci',
  'Sleduj, čo urobí Lucia so svojimi poslancami.': 'Sleduj, co udělá Lucia se svými poslanci.',
  'V ukážke Luciinu pomoc prijmi.': 'V ukázce Luciinu pomoc přijmi.',
  'Pomôž aj ty': 'Pomoz i ty',
  'Rovnako môžeš pomôcť ty. Keď sľub v tvojom smere prejde rýchlejšie, skôr za svoje ÁNO získaš body.':
    'Stejně můžeš pomoct ty. Když slib v tvém směru projde rychleji, dřív za své ANO získáš body.',
  'Figúrka je polopriehľadná, kým majiteľ nesúhlasí.': 'Figurka je poloprůhledná, dokud majitel nesouhlasí.',
  'Klikni na + pri Luciinom sľube {card}.': 'Klikni na + u Luciina slibu {card}.',
  'Lucia rozdeľuje poslancov': 'Lucia rozděluje poslance',
  'Malý sľub je hotový hneď, veľký treba začať včas.': 'Malý slib je hotový hned, velký je třeba začít včas.',
  'Štefan rozdeľuje poslancov': 'Štefan rozděluje poslance',
  'Karta opozície leží lícom dolu. Vidíš iba počet poslancov, nie to, či ide o Kritiku alebo Antikampaň.':
    'Karta opozice leží lícem dolů. Vidíš jen počet poslanců, ne to, jestli jde o Kritiku nebo Antikampaň.',
  'Nina rozdeľuje poslancov': 'Nina rozděluje poslance',
  'Nina volí rovnako ako Štefan. Viac poslancov na karte opozície môže priniesť viac bodov, na sľuboch však budú chýbať.':
    'Nina volí stejně jako Štefan. Víc poslanců na kartě opozice může přinést víc bodů, na slibech ale budou chybět.',
  'Použiť všetkých poslancov nemusíš. Výbory sa skončia, keď sú pripravené všetky strany, v online hre najneskôr po 2 minútach.':
    'Použít všechny poslance nemusíš. Výbory skončí, když jsou připravené všechny strany, v online hře nejpozději po 2 minutách.',
  'Klikni na Hotovo.': 'Klikni na Hotovo.',
  'V ukážke teraz klikni na Hotovo.': 'V ukázce teď klikni na Hotovo.',
  'Krok 2: tlačový brífing': 'Krok 2: tiskový brífink',
  'Opozícia odhaľuje karty. Štefan aj Nina hrajú Kritiku, a tak má každá z ich strán bod za svojho poslanca na karte.':
    'Opozice odhaluje karty. Štefan i Nina hrají Kritiku, a tak má každá z jejich stran bod za svého poslance na kartě.',
  'Každý kritik navyše odstráni 1 cudzieho poslanca zo sľubu. Pozri sa, koho si vyberú.':
    'Každý kritik navíc odstraní 1 cizího poslance ze slibu. Podívej se, koho si vyberou.',
  'Štefan odstraňuje poslanca': 'Štefan odstraňuje poslance',
  'Je to tvoj sľub s hodnotou 3, za ktorý môžeš mať až 9 bodov. Kritika sa oplatí najviac práve tam.':
    'Je to tvůj slib s hodnotou 3, za který můžeš mít až 9 bodů. Kritika se vyplatí nejvíc právě tam.',
  'Ešte ho stihneš: poslanca naň môžeš pridať v 2., 3. aj 4. roku.': 'Ještě ho stihneš: poslance na něj můžeš přidat ve 2., 3. i 4. roce.',
  'Kritik vyberá, koho poslanca odstráni.': 'Kritik vybírá, čího poslance odstraní.',
  'Nina odstraňuje poslanca': 'Nina odstraňuje poslance',
  'Nina tak spomaľuje pravicový sľub, ktorý je proti cieľu jej strany.': 'Nina tak zpomaluje pravicový slib, který je proti cíli její strany.',
  'Odstránení poslanci sa vracajú, o rok ich môžeš použiť znova. O sľube, ktorému poslanec chýba, sa tento rok nehlasuje.':
    'Odstranění poslanci se vracejí, za rok je můžeš použít znovu. O slibu, kterému poslanec chybí, se letos nehlasuje.',
  'Ako sa vyhodnotia karty opozície': 'Jak se vyhodnotí karty opozice',
  'Kritici si pomáhajú, kým ich niekto nepodrazí: jediná Antikampaň im zoberie všetky body.':
    'Kritici si pomáhají, dokud je někdo nepodrazí: jediná Antikampaň jim vezme všechny body.',
  'Opozícia sa preto dohaduje rovnako ako koalícia, a rovnako môže podviesť.': 'Opozice se proto domlouvá stejně jako koalice, a stejně může podvést.',
  'Krok 3: poslanecké grémium': 'Krok 3: poslanecké grémium',
  'Na hlasovanie idú iba sľuby s plným počtom poslancov. Poradie určuje premiér, teraz teda ty.':
    'K hlasování jdou jen sliby s plným počtem poslanců. Pořadí určuje premiér, teď tedy ty.',
  'Zvyčajne sa oplatí dať vlastné sľuby dopredu, kým máš istú podporu partnera.':
    'Obvykle se vyplatí dát vlastní sliby dopředu, dokud máš jistou podporu partnera.',
  'Šípkami uprav poradie a potvrď ho.': 'Šipkami uprav pořadí a potvrď ho.',
  'Najprv potvrď poradie hlasovania.': 'Nejdřív potvrď pořadí hlasování.',
  Hlasovanie: 'Hlasování',
  'Krok 4: parlament hlasuje. Každá strana hlasuje všetkými svojimi poslancami naraz a treba ich aspoň 8.':
    'Krok 4: parlament hlasuje. Každá strana hlasuje všemi svými poslanci najednou a je jich třeba aspoň 8.',
  'Poslanci zo sľubu sa po hlasovaní vracajú svojim stranám.': 'Poslanci ze slibu se po hlasování vracejí svým stranám.',
  'Počas hlasovania sa nediskutuje. V online hre máš na hlas 10 sekúnd, kto nestihne, tomu sa ráta NIE.':
    'Během hlasování se nediskutuje. V online hře máš na hlas 10 sekund, kdo to nestihne, tomu se počítá NE.',

  // Chapter 6: government in the opposition
  'Rok 2: skús si opozíciu': 'Rok 2: vyzkoušej si opozici',
  'Pre ukážku si teraz vymeníme roly. Vládnu Lucia, Štefan a Nina, tvoja strana je v opozícii.':
    'Pro ukázku si teď vyměníme role. Vládnou Lucia, Štefan a Nina, tvoje strana je v opozici.',
  'V skutočnej hre sa roly po zostavení koalície už nemenia.': 'Ve skutečné hře se role po sestavení koalice už nemění.',
  'Karty opozície': 'Karty opozice',
  'Antikampaň ti dá bod za každého poslanca, ktorého na ňu položíš. V opozícii je teraz iba tvoja strana, takže ti ju nikto nezruší.':
    'Antikampaň ti dá bod za každého poslance, kterého na ni položíš. V opozici je teď jen tvoje strana, takže ti ji nikdo nezruší.',
  'Kritika bez ďalšieho kritika body nedá, zato odstráni 1 cudzieho poslanca. Ak tým zablokuješ hotový sľub, súper príde o body.':
    'Kritika bez dalšího kritika body nedá, zato odstraní 1 cizího poslance. Když tím zablokuješ hotový slib, soupeř přijde o body.',
  'Sľuby môžeš pripravovať aj v opozícii, na schválenie však potrebuješ hlasy ostatných.':
    'Sliby můžeš připravovat i v opozici, ke schválení ale potřebuješ hlasy ostatních.',
  'Na sľub sa dá pridať 1 poslanec za rok, veľké sľuby preto rastú postupne.': 'Na slib se dá přidat 1 poslanec za rok, velké sliby proto rostou postupně.',
  'Štefan je teraz v koalícii, kartu opozície preto nemá.': 'Štefan je teď v koalici, kartu opozice proto nemá.',
  'Rozdelené majú všetci súperi, čaká sa už iba na tvoju stranu.': 'Rozděleno mají všichni soupeři, čeká se už jen na tvoji stranu.',
  'Zahraj kartu opozície': 'Zahraj kartu opozice',
  'Tlačidlom ⇄ prepneš medzi Antikampaňou a Kritikou, tlačidlom + pridáš poslanca. Vyber si, čo chceš vyskúšať.':
    'Tlačítkem ⇄ přepneš mezi Antikampaní a Kritikou, tlačítkem + přidáš poslance. Vyber si, co chceš vyzkoušet.',
  'Nezabudni pridať po 1 poslancovi aj na vlastné sľuby, nech ich do 4. roka stihneš.':
    'Nezapomeň přidat po 1 poslanci i na vlastní sliby, ať je do 4. roku stihneš.',
  'Daj na kartu opozície aspoň 1 poslanca a klikni na Hotovo.': 'Dej na kartu opozice aspoň 1 poslance a klikni na Hotovo.',
  'Najprv daj aspoň 1 poslanca na kartu opozície.': 'Nejdřív dej aspoň 1 poslance na kartu opozice.',
  'V tejto ukážke pripravuj iba vlastné sľuby.': 'V této ukázce připravuj jen vlastní sliby.',
  'Teraz rozdeľuj poslancov.': 'Teď rozděluj poslance.',
  'Odstráň poslanca': 'Odstraň poslance',
  'Kritika ti teraz dovolí odstrániť jedného cudzieho poslanca. Najviac zabolí na sľube, ktorý je už hotový: tento rok sa o ňom hlasovať nebude.':
    'Kritika ti teď dovolí odstranit jednoho cizího poslance. Nejvíc zabolí na slibu, který je už hotový: letos se o něm hlasovat nebude.',
  'Vyber poslanca, ktorého odstrániš.': 'Vyber poslance, kterého odstraníš.',
  'Najprv vyber poslanca.': 'Nejdřív vyber poslance.',
  'Výsledok brífingu': 'Výsledek brífinku',
  'Antikampaň ti priniesla {points}.': 'Antikampaň ti přinesla {points}.',
  'Osamotená Kritika body neprináša.': 'Osamocená Kritika body nepřináší.',
  'Sľub {card} tento rok na hlasovanie nejde.': 'Slib {card} letos k hlasování nejde.',
  'Zo sľubu {card} odišiel jeden poslanec, súper ho musí o rok pridať znova.': 'Ze slibu {card} odešel jeden poslanec, soupeř ho musí za rok přidat znovu.',
  'Rozloženie sľubov sa nemení, hlasovať sa bude o všetkých hotových.': 'Rozložení slibů se nemění, hlasovat se bude o všech hotových.',
  'Poradie určuje niekto iný': 'Pořadí určuje někdo jiný',
  'Premiérom je teraz Lucia, a tak o poradí hlasovania nerozhoduješ. Lucia {what}':
    'Premiérem je teď Lucia, a tak o pořadí hlasování nerozhoduješ. Lucia {what}',
  'O hlasoch sa dá vyjednávať až do začiatku hlasovania.': 'O hlasech se dá vyjednávat až do začátku hlasování.',
  'Hlasuje aj opozícia, a za sľuby vo svojom smere získava body rovnako ako koalícia.':
    'Hlasuje i opozice a za sliby ve svém směru získává body stejně jako koalice.',

  // Chapter 7: free years
  'Posledné dva roky sú na tebe': 'Poslední dva roky jsou na tobě',
  'Teraz už poznáš všetky kroky. Roky 3 a 4 odohraj bez pokynov, dostaneš už iba rady.':
    'Teď už znáš všechny kroky. Roky 3 a 4 odehraj bez pokynů, dostaneš už jen rady.',
  'V ktorej role chceš pokračovať?': 'Ve které roli chceš pokračovat?',
  'V koalícii': 'V koalici',
  'V opozícii': 'V opozici',
  'Preskočiť na záver': 'Přeskočit na závěr',
  '{who} ho prijíma {state}.': '{who} ho přijímá {state}.',
  '{who} ho odmieta.': '{who} ho odmítá.',
  'Sleduj, akú kartu zahrá.': 'Sleduj, jakou kartu zahraje.',
  'Rok {year}: {what}': 'Rok {year}: {what}',
  'tlačový brífing': 'tiskový brífink',
  'Poradie určuje {who}': 'Pořadí určuje {who}',
  '{who} vyberá poslanca': '{who} vybírá poslance',
  '{who} odpovedá na ponuku': '{who} odpovídá na nabídku',
  '{who} rozdeľuje poslancov': '{who} rozděluje poslance',
  'Koniec hry: vyhrávaš!': 'Konec hry: vyhráváš!',
  'Koniec hry: {n}. miesto': 'Konec hry: {n}. místo',
  'Tvoja strana má {points}: za poslancov {seats}, za vlastné sľuby {own}, za hlasovanie {votes}, za opozíciu {opposition}.':
    'Tvoje strana má {points}: za poslance {seats}, za vlastní sliby {own}, za hlasování {votes}, za opozici {opposition}.',
  'Tri rady na záver: každý volič je bod aj poslanec na 4 roky. Veľké sľuby začni pripravovať hneď v 1. roku. Hlasuj ÁNO, iba keď ti to prinesie body alebo protislužbu.':
    'Tři rady na závěr: každý volič je bod i poslanec na 4 roky. Velké sliby začni připravovat hned v 1. roce. Hlasuj ANO, jen když ti to přinese body nebo protislužbu.',
  Výbory: 'Výbory',
  'Čaká sa na ostatné strany.': 'Čeká se na ostatní strany.',
  '{who} chce prísť na tvoj sľub {card}. Prijmi, ak bude sľub vďaka tomu skôr hotový: tvoje body za vlastných poslancov ostanú.':
    '{who} chce přijít na tvůj slib {card}. Přijmi, pokud bude slib díky tomu dřív hotový: tvoje body za vlastní poslance zůstanou.',
  'Rok {year}: výbory': 'Rok {year}: výbory',
  'Do konca hry ešte stihneš: {cards}.': 'Do konce hry ještě stihneš: {cards}.',
  'Vlastné sľuby už bez pomoci nestihneš, skús pomôcť sľubom vo svojom smere.': 'Vlastní sliby už bez pomoci nestihneš, zkus pomoct slibům ve svém směru.',
  'Voľných poslancov daj na kartu opozície, Antikampaň ti dá bod za každého.': 'Volné poslance dej na kartu opozice, Antikampaň ti dá bod za každého.',
  'Mysli aj na hlasy: sľub podporí partner alebo strana s rovnakou farbou.': 'Mysli i na hlasy: slib podpoří partner nebo strana se stejnou barvou.',
  'Keď skončíš, klikni na Hotovo.': 'Až skončíš, klikni na Hotovo.',
  'Vyber poslanca, ktorého odstrániš. Najviac zabolí na hotovom sľube.': 'Vyber poslance, kterého odstraníš. Nejvíc zabolí na hotovém slibu.',
  'Pozri si, čo hrala opozícia a ktoré sľuby zasiahla.': 'Podívej se, co hrála opozice a které sliby zasáhla.',
  'Tento rok nie je pripravený žiadny sľub, hlasovať sa nebude.': 'Letos není připravený žádný slib, hlasovat se nebude.',
  'Poradie hlasovania určuješ ty. Svoje sľuby daj dopredu.': 'Pořadí hlasování určuješ ty. Své sliby dej dopředu.',
  'Poradie hlasovania určuje premiér.': 'Pořadí hlasování určuje premiér.',
  'Čaká sa na ostatné hlasy.': 'Čeká se na ostatní hlasy.',
};
