import type { Dict } from '../text';

/** The model game: its steps, the explanations of the rivals' moves and the advice. */
export const TUTORIAL_EN: Dict = {
  // Frame
  'Sleduj zvýraznený riadok.': 'Watch the highlighted row.',
  Znova: 'Again',
  'Založiť hru': 'Create a game',
  'Zmeniť rolu': 'Change role',
  Ďalej: 'Next',
  'Urob to za mňa': 'Do it for me',
  Kapitola: 'Chapter',
  'Sprievodca tutoriálom': 'Tutorial guide',
  Rada: 'Tip',
  Skryť: 'Hide',
  Ukončiť: 'Exit',
  'Ukončiť tutoriál': 'Exit the tutorial',
  'Otoč telefón na výšku': 'Turn your phone upright',
  'Na šírku sa sprievodca a herný stôl vedľa seba nezmestia.': 'The guide and the table do not fit side by side in landscape.',
  'Tvoja cieľová karta': 'Your goal card',

  // Figures
  'Jediná Kritika: bez bodov.': 'One Criticism alone: no points.',
  'Odstráni 1 poslanca zo sľubu.': 'It removes 1 MP from a promise.',
  'Všetci hrajú Kritiku: každý má bod za svojho poslanca na karte.': 'Everyone plays Criticism: each gets a point for each of their MPs on the card.',
  'Každý odstráni 1 poslanca.': 'Each removes 1 MP.',
  'Jediná Antikampaň: bod za každého svojho poslanca na karte.': 'One Negative campaign alone: a point for each own MP on the card.',
  'Antikampaň berie body za poslancov na všetkých kartách.': 'Negative campaign takes the points for MPs on all cards.',
  'Kritika je bez bodov, iba odstráni 1 poslanca.': 'Criticism gets no points, it only removes 1 MP.',
  'Antikampane sa navzájom zrušia: bez bodov.': 'Negative campaigns cancel each other out: no points.',
  'Každá Antikampaň má body iba za poslancov na Kritike.': 'Each Negative campaign gets points only for the MPs on Criticism.',
  Voliči: 'Voters',
  'Presvedč 1 cudzieho voliča': 'Convince 1 voter of another party',
  'Presvedč 2 cudzích voličov': 'Convince 2 voters of other parties',
  'Odstráň z plánika 1 voliča': 'Remove 1 voter from the board',
  'Silnejší súper odstráni 2 svojich voličov': 'A stronger opponent removes 2 of their voters',
  'Obmedzenie súpera': 'Limiting an opponent',
  'V najbližšom ťahu nesmie hrať sľub': 'Cannot play a promise on their next turn',
  'V najbližšom ťahu smie hrať iba sľub': 'Can only play a promise on their next turn',
  'Na konci ťahu si nepotiahne kartu': 'Does not draw a card at the end of the turn',
  'Príde o 1 kartu z ruky': 'Loses 1 card from their hand',
  'Tvoje karty': 'Your cards',
  'Potiahni si 2 karty': 'Draw 2 cards',
  'Nájdi si v balíčku ľubovoľnú kartu': 'Find any card in your deck',
  'Vráť si kartu z odhodených': 'Take back a discarded card',
  'Pozri a zoraď 5 vrchných kariet balíčka': 'Look at and arrange the top 5 cards of the deck',
  'Poradie a opakovanie': 'Order and repeating',
  'Otoč poradie hry': 'Reverse the order of play',
  'Urči, kto je na ťahu po tebe': 'Decide who plays after you',
  'Zopakuj poslednú aktivitu vybraného hráča': 'Repeat the last activity of a chosen player',

  // Chapters
  Strany: 'Parties',
  Kampaň: 'Campaign',
  'Voľby a body': 'Election and points',
  Koalícia: 'Coalition',
  'Vláda: koalícia': 'In government',
  'Vláda: opozícia': 'In opposition',
  'Dohraj hru': 'Finish the game',

  // Parts of sentences
  tvoj: 'your',
  tvojho: 'your',
  Luciin: 'Lucia’s',
  Luciinho: 'Lucia’s',
  Štefanov: 'Štefan’s',
  Štefanovho: 'Štefan’s',
  Ninin: 'Nina’s',
  Nininho: 'Nina’s',
  '{n} {n|bod|body|bodov}': '{n} {n|point|points}',
  '({n} z {value}, pripravený)': '({n} of {value}, ready)',
  '({n} z {value})': '({n} of {value})',
  '{a} {b}': '{a} {b}',
  '{who} {what}': '{who} {what}',
  '{i}. {card}': '{i}. {card}',

  // What the rivals do and why
  'ponúka poslanca na {whose} sľub {card}.': 'offers an MP for {whose} promise {card}.',
  'pridáva poslanca na sľub {card} {state}.': 'adds an MP to the promise {card} {state}.',
  'Keď prejde, získa body aj táto strana.': 'If it passes, this party gains points too.',
  'Pomáha tak partnerovi.': 'This helps a partner.',
  'Za pomoc môže čakať protislužbu.': 'Such help may call for a favour in return.',
  'berie späť poslanca zo sľubu {card}.': 'takes back an MP from the promise {card}.',
  'prijíma {whose} poslanca na sľub {card} {state}.': 'accepts {whose} MP on the promise {card} {state}.',
  'odmieta {whose} poslanca na sľube {card}. Znova sa dá ponúknuť až o rok.':
    'refuses {whose} MP on the promise {card}. The next offer is possible only in a year.',
  'odmieta {whose} poslanca na sľube {card}.': 'refuses {whose} MP on the promise {card}.',
  'kladie {n} {n|poslanca|poslancov} na kartu opozície. Ktorá to je, sa ukáže až na brífingu.':
    'puts {n} {n|MP|MPs} on an opposition card. Which one it is will only show at the briefing.',
  'berie späť poslancov z karty opozície.': 'takes back the MPs from the opposition card.',
  'odstraňuje {whose} poslanca zo sľubu {card}.': 'removes {whose} MP from the promise {card}.',
  'odstraňuje {whose} poslanca z tvojho sľubu {card}.': 'removes {whose} MP from your promise {card}.',
  'odstraňuje {whose} poslanca zo {owner} sľubu {card}.': 'removes {whose} MP from {owner} promise {card}.',
  'odstraňuje {whose} poslanca z {owner} sľubu {card}.': 'removes {whose} MP from {owner} promise {card}.',
  'Bol pripravený, ale tento rok sa o ňom hlasovať nebude.': 'It was ready, but there will be no vote on it this year.',
  'nikoho neodstraňuje.': 'removes nobody.',
  'dáva na hlasovanie jediný pripravený sľub: {card}.': 'puts the only ready promise to a vote: {card}.',
  'určuje poradie: {cards}.': 'sets the order: {cards}.',
  'vlastné sľuby sú už splnené alebo pripravené': 'its own promises are already fulfilled or ready',
  'všetci poslanci tejto strany už pracujú': 'all MPs of this party are already at work',
  'zvyšné vlastné sľuby sa už do konca hry nedajú stihnúť': 'its other promises cannot be finished before the end of the game',
  'zvyšné vlastné sľuby by teraz v parlamente nezískali väčšinu': 'its other promises would not get a majority in parliament now',
  'Tento rok nikoho nepridáva: {why}.': 'Adds nobody this year: {why}.',
  'Tento rok nikoho nepridáva.': 'Adds nobody this year.',
  'hrá Kritiku: +{n} b. Kritici sa zhodli, každý má bod za svojho poslanca na karte.':
    'plays Criticism: +{n} {n|pt|pts}. The critics agree, so each gets a point for each of their MPs on the card.',
  'hrá Kritiku bez bodov: body z nej berie Antikampaň.': 'plays Criticism for no points: the Negative campaign takes them.',
  'hrá Kritiku bez bodov: osamotená Kritika ich neprináša.': 'plays Criticism for no points: alone it does not bring any.',
  'hrá Antikampaň: +{n} b. Nie je jediná, ráta sa jej preto iba Kritika.':
    'plays Negative campaign: +{n} {n|pt|pts}. It is not the only one, so only the MPs on Criticism count.',
  'hrá Antikampaň bez bodov: Antikampane sa navzájom zrušili.': 'plays Negative campaign for no points: the Negative campaigns cancelled each other out.',
  'hrá Antikampaň: +{n} b. Má bod za každého poslanca na všetkých kartách opozície.':
    'plays Negative campaign: +{n} {n|pt|pts}, a point for each MP on all opposition cards.',
  'hrá Antikampaň: +{n} b. Má bod za každého poslanca na svojej karte.':
    'plays Negative campaign: +{n} {n|pt|pts}, a point for each MP on its own card.',
  'je to vlastný sľub': 'it is their own promise',
  'má tento smer v cieli': 'this direction is in their goal',
  'podporuje partnera z koalície': 'support for a coalition partner',
  'podporuje jeho majiteľa': 'support for its owner',
  'sľub je proti cieľu tejto strany': 'the promise goes against this party’s goal',
  'tejto strane sľub body nedáva': 'the promise brings this party no points',
  'majiteľ sľubu by získal viac': 'the owner would gain more',
  '{who} hlasuje ÁNO: {why}': '{who} votes YES: {why}',
  '{who} hlasuje NIE: {why}': '{who} votes NO: {why}',
  '{said} (+{n} b.).': '{said} (+{n} {n|pt|pts}).',
  '{said} (−{n} b.).': '{said} (−{n} {n|pt|pts}).',
  '{said}.': '{said}.',

  // Your vote and its result
  Ľavicový: 'left-wing',
  Pravicový: 'right-wing',
  Konzervatívny: 'conservative',
  Progresívny: 'progressive',
  Sivý: 'grey',
  'Hlasovanie: {card}': 'Vote: {card}',
  'Tvoj vlastný sľub. Ak prejde, získaš {gain} b.: hodnota {value} × {mps}.': 'Your own promise. If it passes, you gain {gain} {gain|pt|pts}: value {value} × {mps}.',
  'Hlasuj ÁNO.': 'Vote YES.',
  'Hlasuj NIE.': 'Vote NO.',
  'Hlasuj podľa seba.': 'Vote as you like.',
  '{dir} sľub je v tvojom cieli. Ak hlasuješ ÁNO a sľub prejde, získaš {value} b. {who} získa {gain} b.':
    'This {dir} promise is in your goal. If you vote YES and it passes, you gain {value} {value|pt|pts}. {who} gains {gain} {gain|pt|pts}.',
  '{dir} sľub je proti tvojmu cieľu. Hlas ÁNO ťa pri schválení stojí {value} b. Hlas NIE ťa nestojí nič, ani keď sľub prejde.':
    'This {dir} promise goes against your goal. A YES costs you {value} {value|pt|pts} if it passes. A NO costs you nothing, even if it passes.',
  'Sivý sľub ti body nedá ani nevezme. Tvoje ÁNO pomôže iba majiteľovi ({who}).':
    'A grey promise neither gives you points nor takes them. Your YES helps only the owner ({who}).',
  'Partnerovi z koalície sa oplatí pomôcť, vráti ti to pri tvojich sľuboch.': 'Helping a coalition partner pays off: they will return it with your promises.',
  'Za taký hlas si v online hre vypýtaj v chate protislužbu, ešte pred hlasovaním.':
    'In an online game, ask for a favour in return for such a vote in the chat, before the voting starts.',
  'Získavaš {points} za vlastný splnený sľub.': 'You gain {points} for your own fulfilled promise.',
  'Získavaš {points}: tvoje ÁNO za sľub v tvojom smere.': 'You gain {points}: your YES to a promise in your direction.',
  'Strácaš {points}: tvoje ÁNO za sľub proti tvojmu cieľu.': 'You lose {points}: your YES to a promise against your goal.',
  'Sľub prešiel, tvoje body sa nemenia.': 'The promise passed, your points stay the same.',
  'Sľub neprešiel, tvoje body sa nemenia.': 'The promise did not pass, your points stay the same.',

  // Limits of the model game
  'V ukážke teraz zahraj kartu {card}.': 'In the model game, play the card {card} now.',
  'V ukážke vyber hráča {who}.': 'In the model game, choose {who}.',
  'Najprv hlasuj kartou ÁNO alebo NIE.': 'First vote with the YES or NO card.',
  'Pokračuj tlačidlom Ďalej.': 'Go on with the Next button.',

  // Chapter 1: parties
  'Vitaj v Democratixe': 'Welcome to Democratix',
  'Vedieš politickú stranu. Vyhráva strana s najviac politickými bodmi.': 'You lead a political party. The party with the most political points wins.',
  'Hra má dve časti: predvolebnú kampaň a vládne obdobie. Začneme kampaňou, k vláde sa dostaneme až po voľbách.':
    'The game has two parts: the election campaign and the government. We start with the campaign and get to the government after the election.',
  'Toto je ukážková hra proti 3 ľahkým súperom. Čas tu nebeží a nič nepokazíš.':
    'This is a model game against 3 easy opponents. There is no clock and you cannot break anything.',
  'Žreb 1: ekonomická orientácia': 'Draw 1: economic orientation',
  'Každá strana si najprv vyžrebuje ekonomickú orientáciu: ľavicu (červená), stred (sivá) alebo pravicu (zelená).':
    'Each party first draws an economic orientation: left (red), centre (grey) or right (green).',
  'Tebe pripadli Individualisti, teda pravica.': 'You got the Individualists, so you are on the right.',
  'Žreb 2: spoločenská orientácia': 'Draw 2: social orientation',
  'Potom spoločenskú: konzervatívnu (modrá), umiernenú (sivá) alebo progresívnu (žltá).':
    'Then a social one: conservative (blue), moderate (grey) or progressive (yellow).',
  'Tebe pripadli Humanisti, teda progresívny smer. Dve strany nikdy nemajú rovnakú kombináciu farieb.':
    'You got the Humanists, so you are progressive. No two parties ever have the same combination of colours.',
  'Tvoja strana: Progresívna pravica': 'Your party: Progressive Right',
  'Z oboch orientácií vznikne strana. Od každej dostaneš balíček 8 kariet, spolu 16.':
    'The two orientations make your party. Each gives you a deck of 8 cards, 16 in total.',
  'Mriežka ukazuje, kde na plániku získavaš voličov. Znamienka + a − aj zvyšok cieľovej karty si vysvetlíme až po voľbách.':
    'The grid shows where on the board you gain voters. We will explain the + and − signs and the rest of the goal card after the election.',
  'Keď hrajú iba traja, každý si pridá ešte tretí balíček.': 'With only three players, everyone adds a third deck.',
  Súperi: 'Opponents',
  'Lucia má s tebou spoločnú pravicu. Nina má spoločný progresívny smer, ale opačnú ekonomiku. Štefan ide v spoločenských otázkach proti tebe.':
    'Lucia shares the right with you. Nina shares the progressive direction, but has the opposite economics. Štefan is against you on social issues.',
  'Porovnaj si mriežky: najviac spoločných políčok má s tebou Lucia, najmenej Štefan.':
    'Compare the grids: Lucia has the most spaces in common with you, Štefan the fewest.',
  'Kliknutím na stranu si pozrieš jej karty.': 'Click a party to see its cards.',

  // Chapter 2: campaign
  'O čo ide v kampani': 'What the campaign is about',
  'V kampani ide o jediné: získať čo najviac voličov.': 'The campaign is about one thing: gaining as many voters as you can.',
  'Každý tvoj volič sa po voľbách zmení na poslanca a za každého poslanca má tvoja strana 1 bod.':
    'After the election each of your voters turns into an MP, and your party gets 1 point for each MP.',
  'Tvoje spektrum': 'Your spectrum',
  'Voličov získavaš iba na 15 políčkach svojho spektra, teda v rohu medzi pravicou a progresívnym smerom.':
    'You gain voters only on the 15 spaces of your spectrum: the corner between right-wing and progressive.',
  'Stredové políčko patrí všetkým. Spektrá strán sa prekrývajú, o spoločné políčka sa bojuje.':
    'The middle space belongs to everyone. Spectrums overlap, and parties fight over the shared spaces.',
  'Každé políčko je jeden volič. Kampaň sa končí, keď je na plániku 15 voličov.': 'Each space holds one voter. The campaign ends when there are 15 voters on the board.',
  'Stmavené políčka do tvojho spektra nepatria.': 'The darkened spaces are outside your spectrum.',
  'Strany na jednom mieste': 'All parties in one place',
  'Tu vidíš, kto má koľko voličov. Zvýraznená je strana na ťahu, teraz si to ty.':
    'Here you see how many voters everyone has. The party whose turn it is stands out; now it is you.',
  'Počet kariet v ruke, vyložené sľuby aj obmedzenia strán nájdeš tiež tu. Na telefóne na strany ťukni.':
    'Cards in hand, promises made and any limits are here too. On a phone, tap the parties.',
  'V ruke máš 4 karty. Na ťahu zahráš jednu a na konci ťahu si jednu potiahneš.':
    'You have 4 cards in hand. On your turn you play one, and at the end of the turn you draw one.',
  'Sľuby majú vľavo hore číslo. Ostatné karty sú aktivity.': 'Promises have a number in the top left corner. The other cards are activities.',
  'Odhodiť kartu smieš, iba ak sa žiadna z ruky nedá zahrať.': 'You may discard a card only when none in your hand can be played.',
  'Karta sľubu': 'A promise card',
  'Sľuby sú hlavný zdroj voličov. Zahraný sľub ostane vyložený pred tebou.': 'Promises are the main source of voters. A promise you play stays in front of you.',
  'Číslo je jeho hodnota. Sľub s hodnotou 3 ti dá 2 voličov, s hodnotou 2 jedného a s hodnotou 1 žiadneho.':
    'The number is its value. A promise of value 3 gives you 2 voters, value 2 gives one and value 1 gives none.',
  'Vykladaj ich bez obáv: za nesplnený sľub nie je žiadny trest.': 'Do not hold back: there is no penalty for a promise you do not keep.',
  'Tvoj prvý ťah': 'Your first turn',
  'Klikni na sľub a potom na 2 voľné políčka. Vyber si ktorékoľvek zo svojho spektra, všetky sú vyznačené.':
    'Click the promise and then 2 empty spaces. Choose any of those in your spectrum, all of them are marked.',
  'Na spoločných políčkach ti súperi môžu voličov neskôr zobrať. Ako sa to robí, uvidíš o chvíľu.':
    'On shared spaces, opponents can take your voters later. You will soon see how.',
  'Zahraj {card} a umiestni 2 voličov.': 'Play {card} and place 2 voters.',
  'Prví voliči': 'First voters',
  'Na plániku máš 2 voličov, sľub leží pri tvojej strane a z balíčka ti pribudla nová karta.':
    'You have 2 voters on the board, the promise lies with your party and you have a new card from the deck.',
  'Teraz idú súperi. Hrá sa po poradí v zozname strán.': 'Now it is your opponents’ turn. Play goes in the order of the list of parties.',
  'Lucia hrá sľub': 'Lucia plays a promise',
  'Kartu, ktorú zahrá súper, vždy uvidíš zväčšenú. Lucia vykladá veľký sľub a získava 2 voličov.':
    'You always see the card an opponent plays enlarged. Lucia makes a big promise and gains 2 voters.',
  'Umiestňuje ich na pravú stranu plánika, kde sa vaše spektrá prekrývajú.': 'They go to the right side of the board, where your spectrums overlap.',
  'Štefan hrá sľub': 'Štefan plays a promise',
  'Aj Štefan začína sľubom s hodnotou 3 a získava 2 voličov. Na začiatku kampane je to najrýchlejšia cesta k voličom.':
    'Štefan also starts with a promise of value 3 and gains 2 voters. At the start of the campaign this is the fastest way to voters.',
  'Všetky ťahy si môžeš znova prečítať v časti Priebeh hry.': 'You can read all turns again in the Game log.',
  'Nina ti berie voliča': 'Nina takes your voter',
  'Toto je aktivita: Nina presviedča tvojho voliča a jeho figúrku nahrádza svojou.':
    'This is an activity: Nina convinces your voter, and a figure of Nina’s party replaces yours.',
  'Môže to urobiť iba na políčku zo svojho spektra. Voliči tam, kam súperi nedosiahnu, sú v bezpečí.':
    'That works only on a space of Nina’s own spectrum. Voters that no opponent can reach are safe.',
  'Nina berie voliča Lucii': 'Nina takes Lucia’s voter',
  'Toto je aktivita: Nina presviedča Luciinho voliča a jeho figúrku nahrádza svojou.':
    'This is an activity: Nina convinces Lucia’s voter, and a figure of Nina’s party replaces Lucia’s.',
  'Môže to urobiť iba na políčku zo svojho spektra. Na tvojich voličov nedosiahne, preto sú pred ňou v bezpečí.':
    'That works only on a space of Nina’s own spectrum. Nina cannot reach your voters, so they are safe here.',
  'Teraz presviedčaš ty': 'Your turn to convince',
  'Presviedčať vieš aj ty. Oplatí sa brať silnejšiemu súperovi a na políčkach, z ktorých ti voliča ťažko vezmú späť.':
    'You can convince voters too. It pays to take them from a stronger opponent, on spaces where they are hard to take back.',
  'Počet voličov na plániku sa presviedčaním nemení.': 'Convincing does not change the number of voters on the board.',
  'Zahraj {card} a vyber 2 cudzích voličov.': 'Play {card} and choose 2 voters of other parties.',
  'Lucia hrá malý sľub': 'Lucia plays a small promise',
  'Sľub s hodnotou 1 nedáva žiadneho voliča. Načo je dobrý, uvidíš po voľbách.': 'A promise of value 1 gives no voter. You will see what it is good for after the election.',
  'Lucia tak odkladá veľký sľub na neskôr a na plániku sa teraz nič nemení.': 'Lucia keeps a big promise for later, and nothing changes on the board now.',
  'Štefan ťa obmedzuje': 'Štefan limits you',
  'Niektoré aktivity brzdia súperov. V najbližšom ťahu nesmieš hrať sľub.': 'Some activities slow opponents down. You cannot play a promise on your next turn.',
  'Obmedzenie platí iba na jeden ťah a vidíš ho aj pri svojej strane.': 'The limit lasts for one turn only, and you can see it next to your party.',
  'Nina hrá sľub': 'Nina plays a promise',
  'Nina získava ďalších 2 voličov. Dáva ich na ľavú stranu plánika, mimo tvojho spektra, takže jej ich nevieš zobrať.':
    'Nina gains 2 more voters. They go to the left side of the board, outside your spectrum, so you cannot take them.',
  'Na ťahu si zasa ty, ale bez sľubov.': 'It is your turn again, but without promises.',
  'Čo všetko vedia aktivity': 'What activities can do',
  'Každý balíček má 2 presviedčacie karty a 3 špeciálne. Toto sú všetky účinky v hre.':
    'Each deck has 2 convincing cards and 3 special ones. These are all the effects in the game.',
  'Text účinku je vždy priamo na karte. Kliknutím kedykoľvek kartu zväčšíš.': 'The effect is always written on the card. Click a card at any time to enlarge it.',
  'Zablokuj súpera': 'Block an opponent',
  'Investigatívny novinár zakáže vybranej strane zahrať v jej najbližšom ťahu sľub. Bez sľubu sa noví voliči získavajú ťažko, preto to zabolí.':
    'Investigative journalist stops the chosen party from playing a promise on its next turn. Without a promise it is hard to gain new voters, so it hurts.',
  'Zahraj Investigatívneho novinára a vyber Ninu.': 'Play Investigative journalist and choose Nina.',
  'Lucia hrá ďalší veľký sľub': 'Lucia plays another big promise',
  'Lucia získava 2 voličov. Dáva ich hore, kam tvoje spektrum nesiaha, takže jej ich nevieš zobrať.':
    'Lucia gains 2 voters. They go to the top, where your spectrum does not reach, so you cannot take them.',
  'Štefan hrá malý sľub': 'Štefan plays a small promise',
  'Sľub s hodnotou 1 voliča nedáva. Veľký sľub si Štefan necháva na ďalší ťah.': 'A promise of value 1 gives no voter. Štefan keeps the big promise for the next turn.',
  'Nina vracia úder': 'Nina strikes back',
  'Nina pre tvoju kartu nesmie hrať sľub, a tak hrá aktivitu. Obmedzuje ňou teba: v najbližšom ťahu smieš hrať iba sľub.':
    'Because of your card, Nina cannot play a promise and plays an activity instead. It limits you: on your next turn you can only play a promise.',
  'Tebe to teraz neprekáža, sľub v ruke máš. Horšie by bolo, keby ti ostali samé aktivity.':
    'That is no problem now, you have a promise in hand. It would be worse if you only had activities left.',
  'Stredný sľub': 'A medium promise',
  'Sľub s hodnotou 2 ti dá 1 voliča. Vyber mu políčko, kam dosiahne čo najmenej súperov.':
    'A promise of value 2 gives you 1 voter. Choose a space that as few opponents as possible can reach.',
  'V online hre máš na ťah 60 sekúnd. Kto nestihne, príde o náhodnú kartu z ruky.':
    'In an online game you have 60 seconds for a turn. If the time runs out, you lose a random card from your hand.',
  'Zahraj {card} a umiestni 1 voliča.': 'Play {card} and place 1 voter.',
  'Lucia hrá stredný sľub': 'Lucia plays a medium promise',
  'Sľub s hodnotou 2 dáva 1 voliča. Na plániku ich je už 12, kampaň sa blíži ku koncu.':
    'A promise of value 2 gives 1 voter. There are already 12 on the board, so the campaign is nearing its end.',
  'Štefan hrá veľký sľub': 'Štefan plays a big promise',
  'Štefan získava 2 voličov a na plániku ich je 14. Pätnásty kampaň okamžite ukončí.':
    'Štefan gains 2 voters and there are 14 on the board. The fifteenth ends the campaign at once.',
  'Kto by mal vtedy získať dvoch voličov, položí už iba jedného.': 'Anyone who should gain two voters then will place only one.',
  'Nina hrá malý sľub': 'Nina plays a small promise',
  'Nina voliča nezískava, posledné miesto na plániku tak ostáva tebe.': 'Nina gains no voter, so the last place on the board is left for you.',
  'Keby sa všetky sľuby minuli skôr, než je plánik plný, každá strana by na konci svojho ťahu dostala jedného voliča zadarmo.':
    'If all promises ran out before the board is full, each party would get one free voter at the end of its turn.',
  'Posledný ťah kampane': 'Last turn of the campaign',
  'Tentoraz môžeš kampaň ukončiť ty. Sľub s hodnotou 3 by ti dal 2 voličov, na plánik sa však zmestí už iba jeden.':
    'This time you can end the campaign. A promise of value 3 would give you 2 voters, but there is room for only one.',
  'Zahraj {card} a umiestni posledného voliča.': 'Play {card} and place the last voter.',

  // Chapter 3: election and points
  'Výsledky volieb': 'Election results',
  'Voliči sa zmenili na poslancov. Tvoja strana ich má {n}, a teda má aj {points}.': 'Voters have turned into MPs. Your party has {n}, and so it also has {points}.',
  'Pri rovnosti je vyššie strana s menším počtom sľubov. Strana bez jediného poslanca z hry vypadáva.':
    'In a tie, the party with fewer promises ranks higher. A party without a single MP is out of the game.',
  'Teraz prídu na rad sľuby': 'Now for the promises',
  'Po kampani sa 4 roky vládne. Strany plnia sľuby, ktoré v kampani vyložili, a získavajú za ne ďalšie body.':
    'After the campaign come 4 years of government. Parties fulfil the promises they made in the campaign and gain more points for them.',
  'Sľub splníš tak, že ho tvoji poslanci pripravia a parlament ho schváli.': 'You fulfil a promise when your MPs prepare it and parliament passes it.',
  'Koľko bodov ti sľuby prinesú, ukazuje pravá časť tvojej cieľovej karty. Prejdeme si ju po riadkoch.':
    'The right side of your goal card shows how many points promises bring you. Let us go through it line by line.',
  'Body za vlastné sľuby': 'Points for your own promises',
  'Keď parlament schváli tvoj sľub, získaš jeho hodnotu za každého svojho poslanca, ktorý ho pripravoval.':
    'When parliament passes your promise, you gain its value for each of your MPs who prepared it.',
  'Príklad: sľub s hodnotou 3 a na ňom 3 tvoji poslanci, to je 9 bodov.': 'Example: a promise of value 3 with 3 of your MPs on it makes 9 points.',
  'Hodnota zároveň určuje, koľko poslancov treba. Sľub s hodnotou 1 preto pripraví jediný poslanec.':
    'The value also says how many MPs are needed. A promise of value 1 therefore takes a single MP.',
  'Body za cudzie sľuby': 'Points for other parties’ promises',
  'Ak hlasuješ ÁNO za cudzí pravicový alebo progresívny sľub a ten prejde, získaš jeho hodnotu.':
    'If you vote YES to another party’s right-wing or progressive promise and it passes, you gain its value.',
  'Práve tieto dva smery ukazuje zelený a žltý štvorček pri tvojej strane.': 'The green and yellow squares next to your party show these two directions.',
  'Pozor na sľuby proti tebe': 'Beware of promises against you',
  'Ak hlasuješ ÁNO za ľavicový alebo konzervatívny sľub a ten prejde, jeho hodnotu stratíš.':
    'If you vote YES to a left-wing or conservative promise and it passes, you lose its value.',
  'Pri hlase NIE nestrácaš nič. Sivé sľuby ti body nedajú ani nevezmú.': 'A NO never costs you anything. Grey promises neither give you points nor take them.',

  // Chapter 4: coalition
  'Vládnuť budú strany, ktoré majú spolu väčšinu: aspoň 8 z 15 poslancov. Navrhuje sa od najsilnejšej strany.':
    'The parties that have a majority together will govern: at least 8 of 15 MPs. The strongest party proposes first.',
  'Každý navrhnutý partner musí súhlasiť, jedno NIE stačí na odmietnutie. Po 2 neúspešných kolách vytvoria koalíciu najsilnejšie strany.':
    'Every proposed partner must agree; one NO is enough to reject it. After 2 failed rounds the strongest parties form the coalition.',
  'Koalícia má dosť hlasov, aby si navzájom schválila sľuby.': 'A coalition has enough votes to pass each other’s promises.',
  Opozícia: 'Opposition',
  'Kto sa do koalície nedostane, je v opozícii. Aj tak pripravuje sľuby a hlasuje, navyše má dve karty.':
    'Whoever does not get into the coalition is in the opposition. They still prepare promises and vote, and also have two cards.',
  'Antikampaň dáva bod za každého poslanca, ktorého na ňu strana položí, ak ju nezahrá aj niekto ďalší.':
    'Negative campaign gives a point for each MP the party puts on it, unless somebody else plays it too.',
  'Kritika odstráni poslanca zo sľubu súpera. Body dáva, iba keď ju zahrajú aspoň dve strany a nikto nezahrá Antikampaň.':
    'Criticism removes an MP from an opponent’s promise. It gives points only when at least two parties play it and nobody plays Negative campaign.',
  'Navrhni koalíciu': 'Propose a coalition',
  'Partnera hľadaj medzi stranami s rovnakou farbou, ich sľuby prinášajú body aj tebe. S Luciou máš spoločnú pravicu a spolu máte {mps}.':
    'Look for a partner among parties with the same colour: their promises bring you points too. You share the right with Lucia, and together you have {mps}.',
  'Premiér určuje poradie hlasovania o sľuboch. Nechaj túto výhodu svojej strane.':
    'The prime minister sets the order of voting on promises. Keep this advantage for your party.',
  'Zaškrtni Luciu, premiéra nechaj pri svojej strane a klikni na Navrhnúť.': 'Tick Lucia, leave the prime minister with your party and click Propose.',
  'V ukážke navrhni koalíciu s Luciou a premiérom z tvojej strany.': 'In the model game, propose a coalition with Lucia and a prime minister from your party.',
  'Koalícia vznikla': 'The coalition is formed',
  'Lucia zvažuje návrh': 'Lucia considers the proposal',
  'Lucia súhlasí: spolu máte väčšinu a pravicové sľuby prinášajú body obom stranám. Štefan a Nina sú v opozícii.':
    'Lucia agrees: together you have a majority, and right-wing promises bring points to both parties. Štefan and Nina are in the opposition.',
  'Keď návrh dostaneš ty, odpovieš kartou ÁNO alebo NIE. V online hre sa vopred dohodnite v chate, komu čo podporíte.':
    'When you get a proposal, you answer with a YES or NO card. In an online game, agree in the chat beforehand whose promises you will support.',
  'Koalícia vznikne, až keď súhlasí každý navrhnutý partner.': 'The coalition is formed only when every proposed partner agrees.',

  // Chapter 5: government in the coalition
  'Štyri roky vlády': 'Four years of government',
  'Každý rok má štyri kroky: parlamentné výbory, tlačový brífing, poslanecké grémium a hlasovanie.':
    'Each year has four steps: parliamentary committees, press briefing, leaders’ meeting and voting.',
  'Každá strana má svoj riadok s vyloženými sľubmi. Prvý je ten tvoj.': 'Each party has its own row with the promises it made. The first one is yours.',
  'Krok 1: parlamentné výbory': 'Step 1: parliamentary committees',
  'Poslancov rozdeľuješ na sľuby. Sľub ide na hlasovanie, až keď je na ňom toľko poslancov, aká je jeho hodnota.':
    'You assign your MPs to promises. A promise goes to a vote only when it has as many MPs as its value.',
  'Na jeden sľub pridáš najviac 1 poslanca za rok. Sľub s hodnotou 3 teda bez pomoci pripravuješ 3 roky.':
    'You can add at most 1 MP to a promise per year. So a promise of value 3 takes you 3 years without help.',
  'Tlačidlom − poslanca vezmeš späť.': 'The − button takes an MP back.',
  'Najprv stredný sľub': 'First the medium promise',
  'Na sľube s hodnotou 2 stačia dvaja poslanci. Jedného dáš ty a s druhým ti môže niekto pomôcť.':
    'A promise of value 2 needs two MPs. You give one, and somebody may help you with the other.',
  'Klikni na + pri sľube {card}.': 'Click + at the promise {card}.',
  'V ukážke pridaj poslanca na sľub {card}.': 'In the model game, add an MP to the promise {card}.',
  'Mysli na ďalšie roky': 'Think of the years ahead',
  'Veľké sľuby treba začať pripravovať hneď, inak ich do konca 4. roka nestihneš. Tvoji 3 poslanci na sľube s hodnotou 3 prinesú 9 bodov.':
    'Big promises must be started right away, or you will not finish them by the end of year 4. Your 3 MPs on a promise of value 3 bring 9 points.',
  'Pridaj po 1 poslancovi na oba svoje sľuby s hodnotou 3.': 'Add 1 MP to each of your two promises of value 3.',
  'V ukážke pridaj po 1 poslancovi na svoje sľuby s hodnotou 3.': 'In the model game, add 1 MP to each of your promises of value 3.',
  'Lucia ponúka pomoc': 'Lucia offers help',
  'Cudzí poslanec môže prísť na tvoj sľub iba s tvojím súhlasom. Tento bude vďaka nemu hotový už tento rok.':
    'Another party’s MP can join your promise only with your consent. With this one, the promise will be ready this very year.',
  'Body za sľub máš len za svojich poslancov. Lucia pomáha, lebo pravicový sľub má v cieli tiež.':
    'You get points for the promise only for your own MPs. Lucia helps because right-wing promises are in that party’s goal too.',
  'Koho odmietneš, ten sa k tomuto sľubu môže prihlásiť znova až o rok.': 'Anyone you refuse can ask about this promise again only in a year.',
  'Klikni na Prijať.': 'Click Accept.',
  'Ponuka pomoci': 'Offer of help',
  'Sleduj, čo urobí Lucia so svojimi poslancami.': 'Watch where Lucia’s MPs go.',
  'V ukážke Luciinu pomoc prijmi.': 'In the model game, accept Lucia’s help.',
  'Pomôž aj ty': 'Now you help',
  'Rovnako môžeš pomôcť ty. Keď sľub v tvojom smere prejde rýchlejšie, skôr za svoje ÁNO získaš body.':
    'You can help in the same way. When a promise in your direction passes sooner, your YES brings you points sooner.',
  'Figúrka je polopriehľadná, kým majiteľ nesúhlasí.': 'The figure stays see-through until the owner agrees.',
  'Klikni na + pri Luciinom sľube {card}.': 'Click + at Lucia’s promise {card}.',
  'Lucia rozdeľuje poslancov': 'Lucia assigns MPs',
  'Malý sľub je hotový hneď, veľký treba začať včas.': 'A small promise is ready at once, a big one must be started in time.',
  'Štefan rozdeľuje poslancov': 'Štefan assigns MPs',
  'Karta opozície leží lícom dolu. Vidíš iba počet poslancov, nie to, či ide o Kritiku alebo Antikampaň.':
    'The opposition card lies face down. You see only the number of MPs, not whether it is Criticism or Negative campaign.',
  'Nina rozdeľuje poslancov': 'Nina assigns MPs',
  'Nina volí rovnako ako Štefan. Viac poslancov na karte opozície môže priniesť viac bodov, na sľuboch však budú chýbať.':
    'Nina does the same as Štefan. More MPs on the opposition card can bring more points, but they will be missing on promises.',
  'Použiť všetkých poslancov nemusíš. Výbory sa skončia, keď sú pripravené všetky strany, v online hre najneskôr po 2 minútach.':
    'You do not have to use all your MPs. The committees end when all parties are ready, in an online game after 2 minutes at the latest.',
  'Klikni na Hotovo.': 'Click Done.',
  'V ukážke teraz klikni na Hotovo.': 'In the model game, click Done now.',
  'Krok 2: tlačový brífing': 'Step 2: press briefing',
  'Opozícia odhaľuje karty. Štefan aj Nina hrajú Kritiku, a tak má každá z ich strán bod za svojho poslanca na karte.':
    'The opposition reveals its cards. Both Štefan and Nina play Criticism, so each of their parties gets a point for its MP on the card.',
  'Každý kritik navyše odstráni 1 cudzieho poslanca zo sľubu. Pozri sa, koho si vyberú.':
    'Each critic also removes 1 MP of another party from a promise. See whom they choose.',
  'Štefan odstraňuje poslanca': 'Štefan removes an MP',
  'Je to tvoj sľub s hodnotou 3, za ktorý môžeš mať až 9 bodov. Kritika sa oplatí najviac práve tam.':
    'It is your promise of value 3, which can bring you up to 9 points. That is where Criticism pays off most.',
  'Ešte ho stihneš: poslanca naň môžeš pridať v 2., 3. aj 4. roku.': 'You can still make it: you can add an MP in years 2, 3 and 4.',
  'Kritik vyberá, koho poslanca odstráni.': 'The critic chooses whose MP to remove.',
  'Nina odstraňuje poslanca': 'Nina removes an MP',
  'Nina tak spomaľuje pravicový sľub, ktorý je proti cieľu jej strany.': 'This slows down a right-wing promise, which goes against the goal of Nina’s party.',
  'Odstránení poslanci sa vracajú, o rok ich môžeš použiť znova. O sľube, ktorému poslanec chýba, sa tento rok nehlasuje.':
    'Removed MPs come back, and you can use them again next year. A promise that lacks an MP is not voted on this year.',
  'Ako sa vyhodnotia karty opozície': 'How opposition cards are resolved',
  'Kritici si pomáhajú, kým ich niekto nepodrazí: jediná Antikampaň im zoberie všetky body.':
    'Critics help each other until somebody betrays them: a single Negative campaign takes all their points.',
  'Opozícia sa preto dohaduje rovnako ako koalícia, a rovnako môže podviesť.': 'So the opposition makes deals just like the coalition, and can cheat just the same.',
  'Krok 3: poslanecké grémium': 'Step 3: leaders’ meeting',
  'Na hlasovanie idú iba sľuby s plným počtom poslancov. Poradie určuje premiér, teraz teda ty.':
    'Only promises with all their MPs go to a vote. The prime minister sets the order, so now it is you.',
  'Zvyčajne sa oplatí dať vlastné sľuby dopredu, kým máš istú podporu partnera.': 'It usually pays to put your own promises first, while your partner’s support is certain.',
  'Šípkami uprav poradie a potvrď ho.': 'Change the order with the arrows and confirm it.',
  'Najprv potvrď poradie hlasovania.': 'Confirm the order of voting first.',
  Hlasovanie: 'Voting',
  'Krok 4: parlament hlasuje. Každá strana hlasuje všetkými svojimi poslancami naraz a treba ich aspoň 8.':
    'Step 4: parliament votes. Each party votes with all its MPs at once, and at least 8 are needed.',
  'Poslanci zo sľubu sa po hlasovaní vracajú svojim stranám.': 'After the vote, the MPs on the promise return to their parties.',
  'Počas hlasovania sa nediskutuje. V online hre máš na hlas 10 sekúnd, kto nestihne, tomu sa ráta NIE.':
    'No talking during the vote. In an online game you have 10 seconds to vote; if you miss it, it counts as NO.',

  // Chapter 6: government in the opposition
  'Rok 2: skús si opozíciu': 'Year 2: try the opposition',
  'Pre ukážku si teraz vymeníme roly. Vládnu Lucia, Štefan a Nina, tvoja strana je v opozícii.':
    'For this model game we now swap roles. Lucia, Štefan and Nina govern, and your party is in the opposition.',
  'V skutočnej hre sa roly po zostavení koalície už nemenia.': 'In a real game the roles do not change once the coalition is formed.',
  'Karty opozície': 'Opposition cards',
  'Antikampaň ti dá bod za každého poslanca, ktorého na ňu položíš. V opozícii je teraz iba tvoja strana, takže ti ju nikto nezruší.':
    'Negative campaign gives you a point for each MP you put on it. Your party is now alone in the opposition, so nobody can cancel it.',
  'Kritika bez ďalšieho kritika body nedá, zato odstráni 1 cudzieho poslanca. Ak tým zablokuješ hotový sľub, súper príde o body.':
    'Criticism without another critic gives no points, but it removes 1 MP of another party. If that blocks a promise that is ready, your opponent loses out on points.',
  'Sľuby môžeš pripravovať aj v opozícii, na schválenie však potrebuješ hlasy ostatných.':
    'You can prepare promises in the opposition too, but you need the others’ votes to pass them.',
  'Na sľub sa dá pridať 1 poslanec za rok, veľké sľuby preto rastú postupne.': 'Only 1 MP can be added to a promise per year, so big promises grow step by step.',
  'Štefan je teraz v koalícii, kartu opozície preto nemá.': 'Štefan is in the coalition now and so has no opposition card.',
  'Rozdelené majú všetci súperi, čaká sa už iba na tvoju stranu.': 'All opponents have assigned their MPs. Only your party is left.',
  'Zahraj kartu opozície': 'Play an opposition card',
  'Tlačidlom ⇄ prepneš medzi Antikampaňou a Kritikou, tlačidlom + pridáš poslanca. Vyber si, čo chceš vyskúšať.':
    'The ⇄ button switches between Negative campaign and Criticism, the + button adds an MP. Choose which one you want to try.',
  'Nezabudni pridať po 1 poslancovi aj na vlastné sľuby, nech ich do 4. roka stihneš.':
    'Do not forget to add 1 MP to each of your own promises, so that you finish them by year 4.',
  'Daj na kartu opozície aspoň 1 poslanca a klikni na Hotovo.': 'Put at least 1 MP on the opposition card and click Done.',
  'Najprv daj aspoň 1 poslanca na kartu opozície.': 'First put at least 1 MP on the opposition card.',
  'V tejto ukážke pripravuj iba vlastné sľuby.': 'In this model game, prepare only your own promises.',
  'Teraz rozdeľuj poslancov.': 'Assign your MPs now.',
  'Odstráň poslanca': 'Remove an MP',
  'Kritika ti teraz dovolí odstrániť jedného cudzieho poslanca. Najviac zabolí na sľube, ktorý je už hotový: tento rok sa o ňom hlasovať nebude.':
    'Criticism now lets you remove one MP of another party. It hurts most on a promise that is already complete: there will be no vote on it this year.',
  'Vyber poslanca, ktorého odstrániš.': 'Choose the MP you will remove.',
  'Najprv vyber poslanca.': 'Choose an MP first.',
  'Výsledok brífingu': 'Result of the briefing',
  'Antikampaň ti priniesla {points}.': 'Negative campaign brought you {points}.',
  'Osamotená Kritika body neprináša.': 'Lone Criticism brings no points.',
  'Sľub {card} tento rok na hlasovanie nejde.': 'The promise {card} does not go to a vote this year.',
  'Zo sľubu {card} odišiel jeden poslanec, súper ho musí o rok pridať znova.':
    'One MP has left the promise {card}, and your opponent must add them again next year.',
  'Rozloženie sľubov sa nemení, hlasovať sa bude o všetkých hotových.': 'The promises stay as they are, and all that are ready will be voted on.',
  'Poradie určuje niekto iný': 'Somebody else sets the order',
  'Premiérom je teraz Lucia, a tak o poradí hlasovania nerozhoduješ. Lucia {what}': 'Lucia is the prime minister now, so you do not decide the order of voting. Lucia {what}',
  'O hlasoch sa dá vyjednávať až do začiatku hlasovania.': 'You can bargain over votes until the voting starts.',
  'Hlasuje aj opozícia, a za sľuby vo svojom smere získava body rovnako ako koalícia.':
    'The opposition votes too, and gains points for promises in its direction just like the coalition.',

  // Chapter 7: free years
  'Posledné dva roky sú na tebe': 'The last two years are up to you',
  'Teraz už poznáš všetky kroky. Roky 3 a 4 odohraj bez pokynov, dostaneš už iba rady.':
    'You know all the steps now. Play years 3 and 4 without instructions; you will only get tips.',
  'V ktorej role chceš pokračovať?': 'In which role do you want to go on?',
  'V koalícii': 'In the coalition',
  'V opozícii': 'In the opposition',
  'Preskočiť na záver': 'Skip to the end',
  '{who} ho prijíma {state}.': '{who} accepts it {state}.',
  '{who} ho odmieta.': '{who} refuses it.',
  'Sleduj, akú kartu zahrá.': 'Watch which card they play.',
  'Rok {year}: {what}': 'Year {year}: {what}',
  'tlačový brífing': 'press briefing',
  'Poradie určuje {who}': '{who} sets the order',
  '{who} vyberá poslanca': '{who} chooses an MP',
  '{who} odpovedá na ponuku': '{who} answers an offer',
  '{who} rozdeľuje poslancov': '{who} assigns MPs',
  'Koniec hry: vyhrávaš!': 'End of the game: you win!',
  'Koniec hry: {n}. miesto': 'End of the game: place {n}',
  'Tvoja strana má {points}: za poslancov {seats}, za vlastné sľuby {own}, za hlasovanie {votes}, za opozíciu {opposition}.':
    'Your party has {points}: {seats} for MPs, {own} for its own promises, {votes} for voting, {opposition} for opposition.',
  'Tri rady na záver: každý volič je bod aj poslanec na 4 roky. Veľké sľuby začni pripravovať hneď v 1. roku. Hlasuj ÁNO, iba keď ti to prinesie body alebo protislužbu.':
    'Three tips to finish: every voter is a point and an MP for 4 years. Start on big promises right in year 1. Vote YES only when it brings you points or a favour in return.',
  Výbory: 'Committees',
  'Čaká sa na ostatné strany.': 'Waiting for the other parties.',
  '{who} chce prísť na tvoj sľub {card}. Prijmi, ak bude sľub vďaka tomu skôr hotový: tvoje body za vlastných poslancov ostanú.':
    '{who} wants to join your promise {card}. Accept if it makes the promise ready sooner: you keep the points for your own MPs.',
  'Rok {year}: výbory': 'Year {year}: committees',
  'Do konca hry ešte stihneš: {cards}.': 'You can still finish before the end of the game: {cards}.',
  'Vlastné sľuby už bez pomoci nestihneš, skús pomôcť sľubom vo svojom smere.':
    'You will not finish your own promises without help. Try helping promises in your direction.',
  'Voľných poslancov daj na kartu opozície, Antikampaň ti dá bod za každého.': 'Put free MPs on the opposition card: Negative campaign gives you a point for each.',
  'Mysli aj na hlasy: sľub podporí partner alebo strana s rovnakou farbou.': 'Think of votes too: a partner or a party with the same colour will support a promise.',
  'Keď skončíš, klikni na Hotovo.': 'When you have finished, click Done.',
  'Vyber poslanca, ktorého odstrániš. Najviac zabolí na hotovom sľube.': 'Choose the MP you will remove. It hurts most on a promise that is ready.',
  'Pozri si, čo hrala opozícia a ktoré sľuby zasiahla.': 'See what the opposition played and which promises it hit.',
  'Tento rok nie je pripravený žiadny sľub, hlasovať sa nebude.': 'No promise is ready this year, so there will be no vote.',
  'Poradie hlasovania určuješ ty. Svoje sľuby daj dopredu.': 'You set the order of voting. Put your own promises first.',
  'Poradie hlasovania určuje premiér.': 'The prime minister sets the order of voting.',
  'Čaká sa na ostatné hlasy.': 'Waiting for the other votes.',
};
