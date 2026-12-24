import type { Dict } from '../text';

/** The model game: its steps, the explanations of the rivals' moves and the advice. */
export const TUTORIAL_DE: Dict = {
  // Frame
  'Sleduj zvýraznený riadok.': 'Achte auf die hervorgehobene Zeile.',
  Znova: 'Noch einmal',
  'Založiť hru': 'Spiel erstellen',
  'Zmeniť rolu': 'Rolle wechseln',
  Ďalej: 'Weiter',
  'Urob to za mňa': 'Mach es für mich',
  Kapitola: 'Kapitel',
  'Sprievodca tutoriálom': 'Tutorial-Begleitung',
  Rada: 'Tipp',
  Skryť: 'Ausblenden',
  Ukončiť: 'Beenden',
  'Ukončiť tutoriál': 'Tutorial beenden',
  'Otoč telefón na výšku': 'Halte das Handy hochkant',
  'Na šírku sa sprievodca a herný stôl vedľa seba nezmestia.': 'Im Querformat passen Anleitung und Spieltisch nicht nebeneinander.',
  'Tvoja cieľová karta': 'Deine Zielkarte',

  // Figures
  'Jediná Kritika: bez bodov.': 'Eine einzelne Kritik: keine Punkte.',
  'Odstráni 1 poslanca zo sľubu.': 'Sie entfernt 1 Abgeordneten von einem Versprechen.',
  'Všetci hrajú Kritiku: každý má bod za svojho poslanca na karte.':
    'Alle spielen Kritik: jede Partei bekommt einen Punkt pro eigenem Abgeordneten auf der Karte.',
  'Každý odstráni 1 poslanca.': 'Jede entfernt 1 Abgeordneten.',
  'Jediná Antikampaň: bod za každého svojho poslanca na karte.': 'Eine einzelne Negativkampagne: ein Punkt pro eigenem Abgeordneten auf der Karte.',
  'Antikampaň berie body za poslancov na všetkých kartách.': 'Die Negativkampagne holt die Punkte für die Abgeordneten auf allen Karten.',
  'Kritika je bez bodov, iba odstráni 1 poslanca.': 'Kritik bringt keine Punkte, sie entfernt nur 1 Abgeordneten.',
  'Antikampane sa navzájom zrušia: bez bodov.': 'Negativkampagnen heben sich gegenseitig auf: keine Punkte.',
  'Každá Antikampaň má body iba za poslancov na Kritike.': 'Jede Negativkampagne bringt nur Punkte für die Abgeordneten auf der Kritik.',
  Voliči: 'Wähler',
  'Presvedč 1 cudzieho voliča': 'Überzeuge 1 fremden Wähler',
  'Presvedč 2 cudzích voličov': 'Überzeuge 2 fremde Wähler',
  'Odstráň z plánika 1 voliča': 'Entferne 1 Wähler vom Spielplan',
  'Silnejší súper odstráni 2 svojich voličov': 'Ein stärkerer Gegner entfernt 2 eigene Wähler',
  'Obmedzenie súpera': 'Gegner einschränken',
  'V najbližšom ťahu nesmie hrať sľub': 'Darf im nächsten Zug kein Versprechen spielen',
  'V najbližšom ťahu smie hrať iba sľub': 'Darf im nächsten Zug nur ein Versprechen spielen',
  'Na konci ťahu si nepotiahne kartu': 'Zieht am Ende des Zuges keine Karte',
  'Príde o 1 kartu z ruky': 'Verliert 1 Handkarte',
  'Tvoje karty': 'Deine Karten',
  'Potiahni si 2 karty': 'Ziehe 2 Karten',
  'Nájdi si v balíčku ľubovoľnú kartu': 'Suche eine beliebige Karte in deinem Deck',
  'Vráť si kartu z odhodených': 'Hol eine abgeworfene Karte zurück',
  'Pozri a zoraď 5 vrchných kariet balíčka': 'Sieh dir die obersten 5 Karten deines Decks an und ordne sie',
  'Poradie a opakovanie': 'Reihenfolge und Wiederholung',
  'Otoč poradie hry': 'Kehre die Spielreihenfolge um',
  'Urči, kto je na ťahu po tebe': 'Bestimme, wer nach dir am Zug ist',
  'Zopakuj poslednú aktivitu vybraného hráča': 'Wiederhole die letzte Aktivität einer anderen Partei',

  // Chapters
  Strany: 'Parteien',
  Kampaň: 'Wahlkampf',
  'Voľby a body': 'Wahl und Punkte',
  Koalícia: 'Koalition',
  'Vláda: koalícia': 'Regierung: Koalition',
  'Vláda: opozícia': 'Regierung: Opposition',
  'Dohraj hru': 'Zu Ende spielen',

  // Parts of sentences
  tvoj: 'dein',
  tvojho: 'deinen',
  Luciin: 'Lucias',
  Luciinho: 'Lucias',
  Štefanov: 'Štefans',
  Štefanovho: 'Štefans',
  Ninin: 'Ninas',
  Nininho: 'Ninas',
  '{n} {n|bod|body|bodov}': '{n} {n|Punkt|Punkte}',
  '({n} z {value}, pripravený)': '({n} von {value}, fertig)',
  '({n} z {value})': '({n} von {value})',
  '{a} {b}': '{a} {b}',
  '{who} {what}': '{who} {what}',
  '{i}. {card}': '{i}. {card}',

  // What the rivals do and why
  'ponúka poslanca na {whose} sľub {card}.': 'bietet einen Abgeordneten für {whose} Versprechen {card} an.',
  'pridáva poslanca na sľub {card} {state}.': 'setzt einen Abgeordneten auf das Versprechen {card} {state}.',
  'Keď prejde, získa body aj táto strana.': 'Wird es angenommen, bekommt auch diese Partei Punkte.',
  'Pomáha tak partnerovi.': 'So hilft man in der Koalition.',
  'Za pomoc môže čakať protislužbu.': 'Für solche Hilfe kann eine Gegenleistung erwartet werden.',
  'berie späť poslanca zo sľubu {card}.': 'holt einen Abgeordneten vom Versprechen {card} zurück.',
  'prijíma {whose} poslanca na sľub {card} {state}.': 'nimmt {whose} Abgeordneten für das Versprechen {card} an {state}.',
  'odmieta {whose} poslanca na sľube {card}. Znova sa dá ponúknuť až o rok.':
    'lehnt {whose} Abgeordneten beim Versprechen {card} ab. Ein neues Angebot ist erst in einem Jahr möglich.',
  'odmieta {whose} poslanca na sľube {card}.': 'lehnt {whose} Abgeordneten beim Versprechen {card} ab.',
  'kladie {n} {n|poslanca|poslancov} na kartu opozície. Ktorá to je, sa ukáže až na brífingu.':
    'setzt {n} {n|Abgeordneten|Abgeordnete} auf eine Oppositionskarte. Welche es ist, zeigt sich erst beim Pressebriefing.',
  'berie späť poslancov z karty opozície.': 'holt die Abgeordneten von der Oppositionskarte zurück.',
  'odstraňuje {whose} poslanca zo sľubu {card}.': 'entfernt {whose} Abgeordneten vom Versprechen {card}.',
  'odstraňuje {whose} poslanca z tvojho sľubu {card}.': 'entfernt {whose} Abgeordneten von deinem Versprechen {card}.',
  'odstraňuje {whose} poslanca zo {owner} sľubu {card}.': 'entfernt {whose} Abgeordneten von {owner} Versprechen {card}.',
  'odstraňuje {whose} poslanca z {owner} sľubu {card}.': 'entfernt {whose} Abgeordneten von {owner} Versprechen {card}.',
  'Bol pripravený, ale tento rok sa o ňom hlasovať nebude.': 'Es war fertig, aber dieses Jahr wird nicht darüber abgestimmt.',
  'nikoho neodstraňuje.': 'entfernt niemanden.',
  'dáva na hlasovanie jediný pripravený sľub: {card}.': 'stellt das einzige fertige Versprechen zur Abstimmung: {card}.',
  'určuje poradie: {cards}.': 'legt die Reihenfolge fest: {cards}.',
  'vlastné sľuby sú už splnené alebo pripravené': 'die eigenen Versprechen sind schon erfüllt oder fertig',
  'všetci poslanci tejto strany už pracujú': 'alle Abgeordneten dieser Partei sind schon im Einsatz',
  'zvyšné vlastné sľuby sa už do konca hry nedajú stihnúť': 'die übrigen eigenen Versprechen sind bis zum Spielende nicht mehr zu schaffen',
  'zvyšné vlastné sľuby by teraz v parlamente nezískali väčšinu': 'die übrigen eigenen Versprechen bekämen im Parlament jetzt keine Mehrheit',
  'Tento rok nikoho nepridáva: {why}.': 'Setzt dieses Jahr niemanden ein: {why}.',
  'Tento rok nikoho nepridáva.': 'Setzt dieses Jahr niemanden ein.',
  'hrá Kritiku: +{n} b. Kritici sa zhodli, každý má bod za svojho poslanca na karte.':
    'spielt Kritik: +{n} Pkt. Die Kritik ist sich einig, jede Partei bekommt einen Punkt pro eigenem Abgeordneten auf der Karte.',
  'hrá Kritiku bez bodov: body z nej berie Antikampaň.': 'spielt Kritik ohne Punkte: Die Negativkampagne holt sie sich.',
  'hrá Kritiku bez bodov: osamotená Kritika ich neprináša.': 'spielt Kritik ohne Punkte: Einzeln bringt sie keine.',
  'hrá Antikampaň: +{n} b. Nie je jediná, ráta sa jej preto iba Kritika.':
    'spielt Negativkampagne: +{n} Pkt. Sie ist nicht die einzige, deshalb zählen nur die Abgeordneten auf der Kritik.',
  'hrá Antikampaň bez bodov: Antikampane sa navzájom zrušili.': 'spielt Negativkampagne ohne Punkte: Die Negativkampagnen haben sich gegenseitig aufgehoben.',
  'hrá Antikampaň: +{n} b. Má bod za každého poslanca na všetkých kartách opozície.':
    'spielt Negativkampagne: +{n} Pkt., einen pro Abgeordnetem auf allen Oppositionskarten.',
  'hrá Antikampaň: +{n} b. Má bod za každého poslanca na svojej karte.': 'spielt Negativkampagne: +{n} Pkt., einen pro Abgeordnetem auf der eigenen Karte.',
  'je to vlastný sľub': 'es ist das eigene Versprechen',
  'má tento smer v cieli': 'diese Richtung gehört zum Ziel',
  'podporuje partnera z koalície': 'Hilfe innerhalb der Koalition',
  'podporuje jeho majiteľa': 'Unterstützung für die andere Partei',
  'sľub je proti cieľu tejto strany': 'das Versprechen ist gegen das Ziel dieser Partei',
  'tejto strane sľub body nedáva': 'das Versprechen bringt dieser Partei keine Punkte',
  'majiteľ sľubu by získal viac': 'die andere Partei bekäme mehr Punkte',
  '{who} hlasuje ÁNO: {why}': '{who} stimmt JA: {why}',
  '{who} hlasuje NIE: {why}': '{who} stimmt NEIN: {why}',
  '{said} (+{n} b.).': '{said} (+{n} Pkt.).',
  '{said} (−{n} b.).': '{said} (−{n} Pkt.).',
  '{said}.': '{said}.',

  // Your vote and its result
  Ľavicový: 'linke',
  Pravicový: 'rechte',
  Konzervatívny: 'konservative',
  Progresívny: 'progressive',
  Sivý: 'graue',
  'Hlasovanie: {card}': 'Abstimmung: {card}',
  'Tvoj vlastný sľub. Ak prejde, získaš {gain} b.: hodnota {value} × {mps}.':
    'Dein eigenes Versprechen. Wird es angenommen, bekommst du {gain} Pkt.: Wert {value} × {mps}.',
  'Hlasuj ÁNO.': 'Stimme JA.',
  'Hlasuj NIE.': 'Stimme NEIN.',
  'Hlasuj podľa seba.': 'Stimme, wie du willst.',
  '{dir} sľub je v tvojom cieli. Ak hlasuješ ÁNO a sľub prejde, získaš {value} b. {who} získa {gain} b.':
    'Dieses {dir} Versprechen gehört zu deinem Ziel. Stimmst du JA und es wird angenommen, bekommst du {value} Pkt. {who} bekommt {gain} Pkt.',
  '{dir} sľub je proti tvojmu cieľu. Hlas ÁNO ťa pri schválení stojí {value} b. Hlas NIE ťa nestojí nič, ani keď sľub prejde.':
    'Dieses {dir} Versprechen ist gegen dein Ziel. Ein JA kostet dich {value} Pkt., wenn es angenommen wird. Ein NEIN kostet dich nichts, auch wenn es durchkommt.',
  'Sivý sľub ti body nedá ani nevezme. Tvoje ÁNO pomôže iba majiteľovi ({who}).':
    'Ein graues Versprechen bringt dir keine Punkte und kostet dich keine. Dein JA hilft nur {who}.',
  'Partnerovi z koalície sa oplatí pomôcť, vráti ti to pri tvojich sľuboch.':
    'Hilfe in der Koalition lohnt sich, bei deinen Versprechen bekommst du sie zurück.',
  'Za taký hlas si v online hre vypýtaj v chate protislužbu, ešte pred hlasovaním.':
    'Verlange im Online-Spiel für so eine Stimme im Chat eine Gegenleistung, noch vor der Abstimmung.',
  'Získavaš {points} za vlastný splnený sľub.': 'Du bekommst {points} für dein erfülltes Versprechen.',
  'Získavaš {points}: tvoje ÁNO za sľub v tvojom smere.': 'Du bekommst {points}: dein JA zu einem Versprechen in deiner Richtung.',
  'Strácaš {points}: tvoje ÁNO za sľub proti tvojmu cieľu.': 'Du verlierst {points}: dein JA zu einem Versprechen gegen dein Ziel.',
  'Sľub prešiel, tvoje body sa nemenia.': 'Das Versprechen ist angenommen, deine Punkte ändern sich nicht.',
  'Sľub neprešiel, tvoje body sa nemenia.': 'Das Versprechen ist abgelehnt, deine Punkte ändern sich nicht.',

  // Limits of the model game
  'V ukážke teraz zahraj kartu {card}.': 'Spiele im Beispiel jetzt die Karte {card}.',
  'V ukážke vyber hráča {who}.': 'Wähle im Beispiel {who}.',
  'Najprv hlasuj kartou ÁNO alebo NIE.': 'Stimme zuerst mit der Karte JA oder NEIN ab.',
  'Pokračuj tlačidlom Ďalej.': 'Klicke auf Weiter.',

  // Chapter 1: parties
  'Vitaj v Democratixe': 'Willkommen bei Democratix',
  'Vedieš politickú stranu. Vyhráva strana s najviac politickými bodmi.':
    'Du führst eine politische Partei. Es gewinnt die Partei mit den meisten politischen Punkten.',
  'Hra má dve časti: predvolebnú kampaň a vládne obdobie. Začneme kampaňou, k vláde sa dostaneme až po voľbách.':
    'Das Spiel hat zwei Teile: Wahlkampf und Regierungszeit. Wir beginnen mit dem Wahlkampf, zur Regierung kommen wir erst nach der Wahl.',
  'Toto je ukážková hra proti 3 ľahkým súperom. Čas tu nebeží a nič nepokazíš.':
    'Das ist ein Beispielspiel gegen 3 leichte Gegner. Hier läuft keine Uhr, und du kannst nichts kaputt machen.',
  'Žreb 1: ekonomická orientácia': 'Los 1: wirtschaftliche Ausrichtung',
  'Každá strana si najprv vyžrebuje ekonomickú orientáciu: ľavicu (červená), stred (sivá) alebo pravicu (zelená).':
    'Jede Partei zieht zuerst eine wirtschaftliche Ausrichtung: links (rot), Mitte (grau) oder rechts (grün).',
  'Tebe pripadli Individualisti, teda pravica.': 'Du hast die Individualisten gezogen, stehst also rechts.',
  'Žreb 2: spoločenská orientácia': 'Los 2: gesellschaftliche Ausrichtung',
  'Potom spoločenskú: konzervatívnu (modrá), umiernenú (sivá) alebo progresívnu (žltá).':
    'Danach eine gesellschaftliche: konservativ (blau), gemäßigt (grau) oder progressiv (gelb).',
  'Tebe pripadli Humanisti, teda progresívny smer. Dve strany nikdy nemajú rovnakú kombináciu farieb.':
    'Du hast die Humanisten gezogen, bist also progressiv. Zwei Parteien haben nie die gleiche Farbkombination.',
  'Tvoja strana: Progresívna pravica': 'Deine Partei: Progressive Rechte',
  'Z oboch orientácií vznikne strana. Od každej dostaneš balíček 8 kariet, spolu 16.':
    'Beide Ausrichtungen zusammen ergeben eine Partei. Zu jeder gehört ein Deck mit 8 Karten, insgesamt 16.',
  'Mriežka ukazuje, kde na plániku získavaš voličov. Znamienka + a − aj zvyšok cieľovej karty si vysvetlíme až po voľbách.':
    'Das Raster zeigt, wo auf dem Spielplan du Wähler gewinnst. Die Zeichen + und − und den Rest der Zielkarte erklären wir nach der Wahl.',
  'Keď hrajú iba traja, každý si pridá ešte tretí balíček.': 'Zu dritt nehmen alle noch ein drittes Deck dazu.',
  Súperi: 'Gegner',
  'Lucia má s tebou spoločnú pravicu. Nina má spoločný progresívny smer, ale opačnú ekonomiku. Štefan ide v spoločenských otázkach proti tebe.':
    'Mit Lucia teilst du die rechte Seite. Mit Nina teilst du die progressive Richtung, aber nicht die Wirtschaft. Štefan steht in gesellschaftlichen Fragen gegen dich.',
  'Porovnaj si mriežky: najviac spoločných políčok má s tebou Lucia, najmenej Štefan.':
    'Vergleiche die Raster: Mit Lucia hast du die meisten Felder gemeinsam, mit Štefan die wenigsten.',
  'Kliknutím na stranu si pozrieš jej karty.': 'Klicke auf eine Partei, um ihre Karten zu sehen.',

  // Chapter 2: campaign
  'O čo ide v kampani': 'Worum es im Wahlkampf geht',
  'V kampani ide o jediné: získať čo najviac voličov.': 'Im Wahlkampf geht es nur um eins: möglichst viele Wähler zu gewinnen.',
  'Každý tvoj volič sa po voľbách zmení na poslanca a za každého poslanca má tvoja strana 1 bod.':
    'Nach der Wahl wird aus jedem deiner Wähler ein Abgeordneter, und für jeden Abgeordneten bekommt deine Partei 1 Punkt.',
  'Tvoje spektrum': 'Dein Spektrum',
  'Voličov získavaš iba na 15 políčkach svojho spektra, teda v rohu medzi pravicou a progresívnym smerom.':
    'Wähler gewinnst du nur auf den 15 Feldern deines Spektrums, also in der Ecke zwischen rechts und progressiv.',
  'Stredové políčko patrí všetkým. Spektrá strán sa prekrývajú, o spoločné políčka sa bojuje.':
    'Das mittlere Feld gehört allen. Die Spektren überschneiden sich, um gemeinsame Felder wird gekämpft.',
  'Každé políčko je jeden volič. Kampaň sa končí, keď je na plániku 15 voličov.':
    'Auf jedes Feld passt ein Wähler. Der Wahlkampf endet, wenn 15 Wähler auf dem Spielplan stehen.',
  'Stmavené políčka do tvojho spektra nepatria.': 'Die abgedunkelten Felder gehören nicht zu deinem Spektrum.',
  'Strany na jednom mieste': 'Alle Parteien an einem Ort',
  'Tu vidíš, kto má koľko voličov. Zvýraznená je strana na ťahu, teraz si to ty.':
    'Hier siehst du, wer wie viele Wähler hat. Hervorgehoben ist die Partei am Zug, jetzt bist du es.',
  'Počet kariet v ruke, vyložené sľuby aj obmedzenia strán nájdeš tiež tu. Na telefóne na strany ťukni.':
    'Auch Handkarten, ausgelegte Versprechen und Einschränkungen findest du hier. Auf dem Handy tippst du dafür auf die Parteien.',
  'V ruke máš 4 karty. Na ťahu zahráš jednu a na konci ťahu si jednu potiahneš.':
    'Du hast 4 Karten auf der Hand. In deinem Zug spielst du eine, am Ende ziehst du eine nach.',
  'Sľuby majú vľavo hore číslo. Ostatné karty sú aktivity.': 'Versprechen haben links oben eine Zahl. Die anderen Karten sind Aktivitäten.',
  'Odhodiť kartu smieš, iba ak sa žiadna z ruky nedá zahrať.': 'Abwerfen darfst du eine Karte nur, wenn keine auf deiner Hand spielbar ist.',
  'Karta sľubu': 'Eine Versprechenskarte',
  'Sľuby sú hlavný zdroj voličov. Zahraný sľub ostane vyložený pred tebou.':
    'Versprechen sind die wichtigste Quelle für Wähler. Ein gespieltes Versprechen bleibt vor dir liegen.',
  'Číslo je jeho hodnota. Sľub s hodnotou 3 ti dá 2 voličov, s hodnotou 2 jedného a s hodnotou 1 žiadneho.':
    'Die Zahl ist sein Wert. Ein Versprechen mit Wert 3 bringt dir 2 Wähler, mit Wert 2 einen und mit Wert 1 keinen.',
  'Vykladaj ich bez obáv: za nesplnený sľub nie je žiadny trest.': 'Leg sie ruhig aus: Für ein nicht erfülltes Versprechen gibt es keine Strafe.',
  'Tvoj prvý ťah': 'Dein erster Zug',
  'Klikni na sľub a potom na 2 voľné políčka. Vyber si ktorékoľvek zo svojho spektra, všetky sú vyznačené.':
    'Klicke auf das Versprechen und dann auf 2 freie Felder. Wähle beliebige Felder deines Spektrums, alle sind markiert.',
  'Na spoločných políčkach ti súperi môžu voličov neskôr zobrať. Ako sa to robí, uvidíš o chvíľu.':
    'Auf gemeinsamen Feldern können dir Gegner später Wähler abnehmen. Wie das geht, siehst du gleich.',
  'Zahraj {card} a umiestni 2 voličov.': 'Spiele {card} und setze 2 Wähler ein.',
  'Prví voliči': 'Die ersten Wähler',
  'Na plániku máš 2 voličov, sľub leží pri tvojej strane a z balíčka ti pribudla nová karta.':
    'Du hast 2 Wähler auf dem Spielplan, das Versprechen liegt bei deiner Partei, und du hast eine neue Karte gezogen.',
  'Teraz idú súperi. Hrá sa po poradí v zozname strán.': 'Jetzt sind die Gegner dran. Gespielt wird in der Reihenfolge der Parteienliste.',
  'Lucia hrá sľub': 'Lucia spielt ein Versprechen',
  'Kartu, ktorú zahrá súper, vždy uvidíš zväčšenú. Lucia vykladá veľký sľub a získava 2 voličov.':
    'Karten der Gegner siehst du immer vergrößert. Lucia legt ein großes Versprechen aus und gewinnt 2 Wähler.',
  'Umiestňuje ich na pravú stranu plánika, kde sa vaše spektrá prekrývajú.':
    'Sie kommen auf die rechte Seite des Spielplans, wo sich eure Spektren überschneiden.',
  'Štefan hrá sľub': 'Štefan spielt ein Versprechen',
  'Aj Štefan začína sľubom s hodnotou 3 a získava 2 voličov. Na začiatku kampane je to najrýchlejšia cesta k voličom.':
    'Auch Štefan beginnt mit einem Versprechen mit Wert 3 und gewinnt 2 Wähler. Am Anfang des Wahlkampfs ist das der schnellste Weg zu Wählern.',
  'Všetky ťahy si môžeš znova prečítať v časti Priebeh hry.': 'Alle Züge kannst du im Spielverlauf noch einmal nachlesen.',
  'Nina ti berie voliča': 'Nina nimmt dir einen Wähler ab',
  'Toto je aktivita: Nina presviedča tvojho voliča a jeho figúrku nahrádza svojou.':
    'Das ist eine Aktivität: Nina überzeugt deinen Wähler und ersetzt deine Figur durch eine eigene.',
  'Môže to urobiť iba na políčku zo svojho spektra. Voliči tam, kam súperi nedosiahnu, sú v bezpečí.':
    'Das geht nur auf Feldern des eigenen Spektrums. Wähler, die kein Gegner erreicht, sind sicher.',
  'Nina berie voliča Lucii': 'Nina nimmt Lucia einen Wähler ab',
  'Toto je aktivita: Nina presviedča Luciinho voliča a jeho figúrku nahrádza svojou.':
    'Das ist eine Aktivität: Nina überzeugt Lucias Wähler und ersetzt dessen Figur durch eine eigene.',
  'Môže to urobiť iba na políčku zo svojho spektra. Na tvojich voličov nedosiahne, preto sú pred ňou v bezpečí.':
    'Das geht nur auf Feldern des eigenen Spektrums. Deine Wähler erreicht Nina nicht, sie sind hier sicher.',
  'Teraz presviedčaš ty': 'Jetzt überzeugst du',
  'Presviedčať vieš aj ty. Oplatí sa brať silnejšiemu súperovi a na políčkach, z ktorých ti voliča ťažko vezmú späť.':
    'Überzeugen kannst du auch. Es lohnt sich bei stärkeren Gegnern und auf Feldern, die sie sich nur schwer zurückholen.',
  'Počet voličov na plániku sa presviedčaním nemení.': 'Die Zahl der Wähler auf dem Spielplan ändert sich dadurch nicht.',
  'Zahraj {card} a vyber 2 cudzích voličov.': 'Spiele {card} und wähle 2 fremde Wähler.',
  'Lucia hrá malý sľub': 'Lucia spielt ein kleines Versprechen',
  'Sľub s hodnotou 1 nedáva žiadneho voliča. Načo je dobrý, uvidíš po voľbách.':
    'Ein Versprechen mit Wert 1 bringt keinen Wähler. Wozu es gut ist, siehst du nach der Wahl.',
  'Lucia tak odkladá veľký sľub na neskôr a na plániku sa teraz nič nemení.':
    'Ein großes Versprechen hebt Lucia für später auf, auf dem Spielplan ändert sich jetzt nichts.',
  'Štefan ťa obmedzuje': 'Štefan schränkt dich ein',
  'Niektoré aktivity brzdia súperov. V najbližšom ťahu nesmieš hrať sľub.':
    'Manche Aktivitäten bremsen die Gegner. In deinem nächsten Zug darfst du kein Versprechen spielen.',
  'Obmedzenie platí iba na jeden ťah a vidíš ho aj pri svojej strane.': 'Die Einschränkung gilt nur einen Zug lang, und du siehst sie auch bei deiner Partei.',
  'Nina hrá sľub': 'Nina spielt ein Versprechen',
  'Nina získava ďalších 2 voličov. Dáva ich na ľavú stranu plánika, mimo tvojho spektra, takže jej ich nevieš zobrať.':
    'Nina gewinnt 2 weitere Wähler. Sie kommen auf die linke Seite des Spielplans, außerhalb deines Spektrums, du kannst sie also nicht abwerben.',
  'Na ťahu si zasa ty, ale bez sľubov.': 'Du bist wieder am Zug, aber ohne Versprechen.',
  'Čo všetko vedia aktivity': 'Was Aktivitäten alles können',
  'Každý balíček má 2 presviedčacie karty a 3 špeciálne. Toto sú všetky účinky v hre.':
    'Jedes Deck hat 2 Karten zum Überzeugen und 3 besondere. Das sind alle Wirkungen im Spiel.',
  'Text účinku je vždy priamo na karte. Kliknutím kedykoľvek kartu zväčšíš.':
    'Die Wirkung steht immer direkt auf der Karte. Mit einem Klick kannst du die Karte jederzeit vergrößern.',
  'Zablokuj súpera': 'Blockiere einen Gegner',
  'Investigatívny novinár zakáže vybranej strane zahrať v jej najbližšom ťahu sľub. Bez sľubu sa noví voliči získavajú ťažko, preto to zabolí.':
    'Die Karte Investigativjournalist verbietet der gewählten Partei, in ihrem nächsten Zug ein Versprechen zu spielen. Ohne Versprechen sind neue Wähler schwer zu gewinnen, das tut weh.',
  'Zahraj Investigatívneho novinára a vyber Ninu.': 'Spiele die Karte Investigativjournalist und wähle Nina.',
  'Lucia hrá ďalší veľký sľub': 'Lucia spielt noch ein großes Versprechen',
  'Lucia získava 2 voličov. Dáva ich hore, kam tvoje spektrum nesiaha, takže jej ich nevieš zobrať.':
    'Lucia gewinnt 2 Wähler. Sie kommen nach oben, wo dein Spektrum nicht hinreicht, du kannst sie also nicht abwerben.',
  'Štefan hrá malý sľub': 'Štefan spielt ein kleines Versprechen',
  'Sľub s hodnotou 1 voliča nedáva. Veľký sľub si Štefan necháva na ďalší ťah.':
    'Ein Versprechen mit Wert 1 bringt keinen Wähler. Das große Versprechen hebt Štefan für den nächsten Zug auf.',
  'Nina vracia úder': 'Nina schlägt zurück',
  'Nina pre tvoju kartu nesmie hrať sľub, a tak hrá aktivitu. Obmedzuje ňou teba: v najbližšom ťahu smieš hrať iba sľub.':
    'Wegen deiner Karte darf Nina kein Versprechen spielen und spielt deshalb eine Aktivität. Sie schränkt dich ein: In deinem nächsten Zug darfst du nur ein Versprechen spielen.',
  'Tebe to teraz neprekáža, sľub v ruke máš. Horšie by bolo, keby ti ostali samé aktivity.':
    'Das stört dich jetzt nicht, du hast ein Versprechen auf der Hand. Schlimmer wäre es, wenn dir nur Aktivitäten geblieben wären.',
  'Stredný sľub': 'Ein mittleres Versprechen',
  'Sľub s hodnotou 2 ti dá 1 voliča. Vyber mu políčko, kam dosiahne čo najmenej súperov.':
    'Ein Versprechen mit Wert 2 bringt dir 1 Wähler. Such ein Feld aus, das möglichst wenige Gegner erreichen.',
  'V online hre máš na ťah 60 sekúnd. Kto nestihne, príde o náhodnú kartu z ruky.':
    'Im Online-Spiel hast du 60 Sekunden pro Zug. Läuft die Zeit ab, verlierst du eine zufällige Handkarte.',
  'Zahraj {card} a umiestni 1 voliča.': 'Spiele {card} und setze 1 Wähler ein.',
  'Lucia hrá stredný sľub': 'Lucia spielt ein mittleres Versprechen',
  'Sľub s hodnotou 2 dáva 1 voliča. Na plániku ich je už 12, kampaň sa blíži ku koncu.':
    'Ein Versprechen mit Wert 2 bringt 1 Wähler. Auf dem Spielplan stehen schon 12, der Wahlkampf geht dem Ende zu.',
  'Štefan hrá veľký sľub': 'Štefan spielt ein großes Versprechen',
  'Štefan získava 2 voličov a na plániku ich je 14. Pätnásty kampaň okamžite ukončí.':
    'Štefan gewinnt 2 Wähler, damit stehen 14 auf dem Spielplan. Der fünfzehnte beendet den Wahlkampf sofort.',
  'Kto by mal vtedy získať dvoch voličov, položí už iba jedného.': 'Wer dann zwei Wähler gewinnen würde, setzt nur noch einen ein.',
  'Nina hrá malý sľub': 'Nina spielt ein kleines Versprechen',
  'Nina voliča nezískava, posledné miesto na plániku tak ostáva tebe.': 'Nina gewinnt keinen Wähler, der letzte Platz auf dem Spielplan bleibt also für dich.',
  'Keby sa všetky sľuby minuli skôr, než je plánik plný, každá strana by na konci svojho ťahu dostala jedného voliča zadarmo.':
    'Wären alle Versprechen gespielt, bevor der Spielplan voll ist, bekäme jede Partei am Ende ihres Zuges einen Wähler geschenkt.',
  'Posledný ťah kampane': 'Der letzte Zug im Wahlkampf',
  'Tentoraz môžeš kampaň ukončiť ty. Sľub s hodnotou 3 by ti dal 2 voličov, na plánik sa však zmestí už iba jeden.':
    'Diesmal kannst du den Wahlkampf beenden. Ein Versprechen mit Wert 3 brächte dir 2 Wähler, es passt aber nur noch einer auf den Spielplan.',
  'Zahraj {card} a umiestni posledného voliča.': 'Spiele {card} und setze den letzten Wähler ein.',

  // Chapter 3: election and points
  'Výsledky volieb': 'Wahlergebnis',
  'Voliči sa zmenili na poslancov. Tvoja strana ich má {n}, a teda má aj {points}.':
    'Aus Wählern sind Abgeordnete geworden. Deine Partei hat {n} und damit auch {points}.',
  'Pri rovnosti je vyššie strana s menším počtom sľubov. Strana bez jediného poslanca z hry vypadáva.':
    'Bei Gleichstand steht die Partei mit weniger Versprechen weiter oben. Eine Partei ohne einen einzigen Abgeordneten scheidet aus.',
  'Teraz prídu na rad sľuby': 'Jetzt sind die Versprechen dran',
  'Po kampani sa 4 roky vládne. Strany plnia sľuby, ktoré v kampani vyložili, a získavajú za ne ďalšie body.':
    'Nach dem Wahlkampf wird 4 Jahre lang regiert. Die Parteien erfüllen ihre Versprechen aus dem Wahlkampf und bekommen dafür weitere Punkte.',
  'Sľub splníš tak, že ho tvoji poslanci pripravia a parlament ho schváli.':
    'Ein Versprechen ist erfüllt, wenn deine Abgeordneten es vorbereiten und das Parlament es annimmt.',
  'Koľko bodov ti sľuby prinesú, ukazuje pravá časť tvojej cieľovej karty. Prejdeme si ju po riadkoch.':
    'Wie viele Punkte dir Versprechen bringen, steht rechts auf deiner Zielkarte. Wir gehen sie Zeile für Zeile durch.',
  'Body za vlastné sľuby': 'Punkte für eigene Versprechen',
  'Keď parlament schváli tvoj sľub, získaš jeho hodnotu za každého svojho poslanca, ktorý ho pripravoval.':
    'Nimmt das Parlament dein Versprechen an, bekommst du seinen Wert für jeden deiner Abgeordneten, der daran gearbeitet hat.',
  'Príklad: sľub s hodnotou 3 a na ňom 3 tvoji poslanci, to je 9 bodov.': 'Beispiel: Ein Versprechen mit Wert 3 und 3 deiner Abgeordneten bringt 9 Punkte.',
  'Hodnota zároveň určuje, koľko poslancov treba. Sľub s hodnotou 1 preto pripraví jediný poslanec.':
    'Der Wert sagt auch, wie viele Abgeordnete nötig sind. Für ein Versprechen mit Wert 1 reicht also ein einziger.',
  'Body za cudzie sľuby': 'Punkte für fremde Versprechen',
  'Ak hlasuješ ÁNO za cudzí pravicový alebo progresívny sľub a ten prejde, získaš jeho hodnotu.':
    'Stimmst du JA zu einem fremden rechten oder progressiven Versprechen und es wird angenommen, bekommst du seinen Wert.',
  'Práve tieto dva smery ukazuje zelený a žltý štvorček pri tvojej strane.':
    'Genau diese zwei Richtungen zeigen das grüne und das gelbe Quadrat bei deiner Partei.',
  'Pozor na sľuby proti tebe': 'Vorsicht bei Versprechen gegen dich',
  'Ak hlasuješ ÁNO za ľavicový alebo konzervatívny sľub a ten prejde, jeho hodnotu stratíš.':
    'Stimmst du JA zu einem linken oder konservativen Versprechen und es wird angenommen, verlierst du seinen Wert.',
  'Pri hlase NIE nestrácaš nič. Sivé sľuby ti body nedajú ani nevezmú.':
    'Mit einem NEIN verlierst du nichts. Graue Versprechen bringen dir keine Punkte und kosten dich keine.',

  // Chapter 4: coalition
  'Vládnuť budú strany, ktoré majú spolu väčšinu: aspoň 8 z 15 poslancov. Navrhuje sa od najsilnejšej strany.':
    'Es regieren die Parteien, die zusammen die Mehrheit haben: mindestens 8 von 15 Abgeordneten. Den ersten Vorschlag macht die stärkste Partei.',
  'Každý navrhnutý partner musí súhlasiť, jedno NIE stačí na odmietnutie. Po 2 neúspešných kolách vytvoria koalíciu najsilnejšie strany.':
    'Alle vorgeschlagenen Partner müssen zustimmen, ein einziges NEIN genügt zur Ablehnung. Nach 2 erfolglosen Runden bilden die stärksten Parteien die Koalition.',
  'Koalícia má dosť hlasov, aby si navzájom schválila sľuby.': 'Eine Koalition hat genug Stimmen, um ihre Versprechen gegenseitig anzunehmen.',
  Opozícia: 'Opposition',
  'Kto sa do koalície nedostane, je v opozícii. Aj tak pripravuje sľuby a hlasuje, navyše má dve karty.':
    'Wer nicht in die Koalition kommt, ist in der Opposition. Auch dort bereitet man Versprechen vor und stimmt ab, dazu kommen zwei eigene Karten.',
  'Antikampaň dáva bod za každého poslanca, ktorého na ňu strana položí, ak ju nezahrá aj niekto ďalší.':
    'Negativkampagne bringt einen Punkt pro Abgeordnetem, den die Partei daraufsetzt, außer jemand anderes spielt sie auch.',
  'Kritika odstráni poslanca zo sľubu súpera. Body dáva, iba keď ju zahrajú aspoň dve strany a nikto nezahrá Antikampaň.':
    'Kritik entfernt einen Abgeordneten von einem fremden Versprechen. Punkte bringt sie nur, wenn mindestens zwei Parteien sie spielen und niemand Negativkampagne spielt.',
  'Navrhni koalíciu': 'Schlage eine Koalition vor',
  'Partnera hľadaj medzi stranami s rovnakou farbou, ich sľuby prinášajú body aj tebe. S Luciou máš spoločnú pravicu a spolu máte {mps}.':
    'Such Partner unter den Parteien mit gleicher Farbe, ihre Versprechen bringen auch dir Punkte. Mit Lucia teilst du die rechte Seite, zusammen habt ihr {mps}.',
  'Premiér určuje poradie hlasovania o sľuboch. Nechaj túto výhodu svojej strane.':
    'Der Premier legt die Reihenfolge der Abstimmung fest. Behalte diesen Vorteil für deine Partei.',
  'Zaškrtni Luciu, premiéra nechaj pri svojej strane a klikni na Navrhnúť.': 'Kreuze Lucia an, lass den Premier bei deiner Partei und klicke auf Vorschlagen.',
  'V ukážke navrhni koalíciu s Luciou a premiérom z tvojej strany.': 'Schlage im Beispiel eine Koalition mit Lucia und einem Premier aus deiner Partei vor.',
  'Koalícia vznikla': 'Die Koalition steht',
  'Lucia zvažuje návrh': 'Lucia überlegt',
  'Lucia súhlasí: spolu máte väčšinu a pravicové sľuby prinášajú body obom stranám. Štefan a Nina sú v opozícii.':
    'Lucia stimmt zu: Zusammen habt ihr die Mehrheit, und rechte Versprechen bringen beiden Parteien Punkte. Štefan und Nina sind in der Opposition.',
  'Keď návrh dostaneš ty, odpovieš kartou ÁNO alebo NIE. V online hre sa vopred dohodnite v chate, komu čo podporíte.':
    'Bekommst du einen Vorschlag, antwortest du mit der Karte JA oder NEIN. Sprecht im Online-Spiel vorher im Chat ab, wer was unterstützt.',
  'Koalícia vznikne, až keď súhlasí každý navrhnutý partner.': 'Die Koalition steht erst, wenn alle vorgeschlagenen Partner zustimmen.',

  // Chapter 5: government in the coalition
  'Štyri roky vlády': 'Vier Jahre Regierung',
  'Každý rok má štyri kroky: parlamentné výbory, tlačový brífing, poslanecké grémium a hlasovanie.':
    'Jedes Jahr hat vier Schritte: Parlamentsausschüsse, Pressebriefing, Ältestenrat und Abstimmung.',
  'Každá strana má svoj riadok s vyloženými sľubmi. Prvý je ten tvoj.': 'Jede Partei hat eine eigene Zeile mit ihren Versprechen. Die erste ist deine.',
  'Krok 1: parlamentné výbory': 'Schritt 1: Parlamentsausschüsse',
  'Poslancov rozdeľuješ na sľuby. Sľub ide na hlasovanie, až keď je na ňom toľko poslancov, aká je jeho hodnota.':
    'Du verteilst Abgeordnete auf Versprechen. Zur Abstimmung kommt ein Versprechen erst, wenn so viele Abgeordnete daran arbeiten, wie sein Wert angibt.',
  'Na jeden sľub pridáš najviac 1 poslanca za rok. Sľub s hodnotou 3 teda bez pomoci pripravuješ 3 roky.':
    'Pro Jahr darfst du höchstens 1 Abgeordneten auf ein Versprechen setzen. Für Wert 3 brauchst du ohne Hilfe also 3 Jahre.',
  'Tlačidlom − poslanca vezmeš späť.': 'Mit der Taste − holst du einen Abgeordneten zurück.',
  'Najprv stredný sľub': 'Zuerst das mittlere Versprechen',
  'Na sľube s hodnotou 2 stačia dvaja poslanci. Jedného dáš ty a s druhým ti môže niekto pomôcť.':
    'Für ein Versprechen mit Wert 2 reichen zwei Abgeordnete. Einen setzt du ein, beim zweiten kann dir jemand helfen.',
  'Klikni na + pri sľube {card}.': 'Klicke auf + beim Versprechen {card}.',
  'V ukážke pridaj poslanca na sľub {card}.': 'Setze im Beispiel einen Abgeordneten auf das Versprechen {card}.',
  'Mysli na ďalšie roky': 'Denk an die nächsten Jahre',
  'Veľké sľuby treba začať pripravovať hneď, inak ich do konca 4. roka nestihneš. Tvoji 3 poslanci na sľube s hodnotou 3 prinesú 9 bodov.':
    'Große Versprechen musst du sofort beginnen, sonst schaffst du sie bis zum Ende des 4. Jahres nicht. Deine 3 Abgeordneten auf einem Versprechen mit Wert 3 bringen 9 Punkte.',
  'Pridaj po 1 poslancovi na oba svoje sľuby s hodnotou 3.': 'Setze je 1 Abgeordneten auf deine beiden Versprechen mit Wert 3.',
  'V ukážke pridaj po 1 poslancovi na svoje sľuby s hodnotou 3.': 'Setze im Beispiel je 1 Abgeordneten auf deine Versprechen mit Wert 3.',
  'Lucia ponúka pomoc': 'Lucia bietet Hilfe an',
  'Cudzí poslanec môže prísť na tvoj sľub iba s tvojím súhlasom. Tento bude vďaka nemu hotový už tento rok.':
    'Fremde Abgeordnete kommen nur mit deiner Zustimmung auf dein Versprechen. Mit diesem hier ist es schon dieses Jahr fertig.',
  'Body za sľub máš len za svojich poslancov. Lucia pomáha, lebo pravicový sľub má v cieli tiež.':
    'Punkte bekommst du nur für eigene Abgeordnete. Lucia hilft, weil rechte Versprechen auch zum Ziel der eigenen Partei gehören.',
  'Koho odmietneš, ten sa k tomuto sľubu môže prihlásiť znova až o rok.': 'Wen du ablehnst, darf erst in einem Jahr wieder für dieses Versprechen anfragen.',
  'Klikni na Prijať.': 'Klicke auf Annehmen.',
  'Ponuka pomoci': 'Angebotene Hilfe',
  'Sleduj, čo urobí Lucia so svojimi poslancami.': 'Sieh dir an, wo Lucia Abgeordnete einsetzt.',
  'V ukážke Luciinu pomoc prijmi.': 'Nimm im Beispiel Lucias Hilfe an.',
  'Pomôž aj ty': 'Hilf auch du',
  'Rovnako môžeš pomôcť ty. Keď sľub v tvojom smere prejde rýchlejšie, skôr za svoje ÁNO získaš body.':
    'Genauso kannst du helfen. Kommt ein Versprechen in deiner Richtung schneller durch, bekommst du für dein JA früher Punkte.',
  'Figúrka je polopriehľadná, kým majiteľ nesúhlasí.': 'Die Figur ist halb durchsichtig, bis die andere Partei zustimmt.',
  'Klikni na + pri Luciinom sľube {card}.': 'Klicke auf + bei Lucias Versprechen {card}.',
  'Lucia rozdeľuje poslancov': 'Lucia verteilt Abgeordnete',
  'Malý sľub je hotový hneď, veľký treba začať včas.': 'Ein kleines Versprechen ist sofort fertig, ein großes muss man rechtzeitig beginnen.',
  'Štefan rozdeľuje poslancov': 'Štefan verteilt Abgeordnete',
  'Karta opozície leží lícom dolu. Vidíš iba počet poslancov, nie to, či ide o Kritiku alebo Antikampaň.':
    'Die Oppositionskarte liegt verdeckt. Du siehst nur, wie viele Abgeordnete darauf stehen, nicht ob es Kritik oder Negativkampagne ist.',
  'Nina rozdeľuje poslancov': 'Nina verteilt Abgeordnete',
  'Nina volí rovnako ako Štefan. Viac poslancov na karte opozície môže priniesť viac bodov, na sľuboch však budú chýbať.':
    'Nina macht es wie Štefan. Mehr Abgeordnete auf der Oppositionskarte können mehr Punkte bringen, fehlen dann aber bei den Versprechen.',
  'Použiť všetkých poslancov nemusíš. Výbory sa skončia, keď sú pripravené všetky strany, v online hre najneskôr po 2 minútach.':
    'Du musst nicht alle Abgeordneten einsetzen. Die Ausschüsse enden, wenn alle Parteien fertig sind, im Online-Spiel spätestens nach 2 Minuten.',
  'Klikni na Hotovo.': 'Klicke auf Fertig.',
  'V ukážke teraz klikni na Hotovo.': 'Klicke im Beispiel jetzt auf Fertig.',
  'Krok 2: tlačový brífing': 'Schritt 2: Pressebriefing',
  'Opozícia odhaľuje karty. Štefan aj Nina hrajú Kritiku, a tak má každá z ich strán bod za svojho poslanca na karte.':
    'Die Opposition deckt ihre Karten auf. Štefan und Nina spielen beide Kritik, also bekommt jede der zwei Parteien einen Punkt für ihren Abgeordneten auf der Karte.',
  'Každý kritik navyše odstráni 1 cudzieho poslanca zo sľubu. Pozri sa, koho si vyberú.':
    'Dazu entfernt jede Kritik 1 fremden Abgeordneten von einem Versprechen. Sieh dir an, wen es trifft.',
  'Štefan odstraňuje poslanca': 'Štefan entfernt einen Abgeordneten',
  'Je to tvoj sľub s hodnotou 3, za ktorý môžeš mať až 9 bodov. Kritika sa oplatí najviac práve tam.':
    'Es ist dein Versprechen mit Wert 3, das dir bis zu 9 Punkte bringen kann. Genau dort lohnt sich Kritik am meisten.',
  'Ešte ho stihneš: poslanca naň môžeš pridať v 2., 3. aj 4. roku.':
    'Du schaffst es trotzdem noch: Du kannst im 2., 3. und 4. Jahr einen Abgeordneten einsetzen.',
  'Kritik vyberá, koho poslanca odstráni.': 'Die Kritik entscheidet, wessen Abgeordneter gehen muss.',
  'Nina odstraňuje poslanca': 'Nina entfernt einen Abgeordneten',
  'Nina tak spomaľuje pravicový sľub, ktorý je proti cieľu jej strany.': 'Das bremst ein rechtes Versprechen, das gegen das Ziel von Ninas Partei ist.',
  'Odstránení poslanci sa vracajú, o rok ich môžeš použiť znova. O sľube, ktorému poslanec chýba, sa tento rok nehlasuje.':
    'Entfernte Abgeordnete kommen zurück, nächstes Jahr kannst du sie wieder einsetzen. Über ein Versprechen, dem jemand fehlt, wird dieses Jahr nicht abgestimmt.',
  'Ako sa vyhodnotia karty opozície': 'So werden Oppositionskarten ausgewertet',
  'Kritici si pomáhajú, kým ich niekto nepodrazí: jediná Antikampaň im zoberie všetky body.':
    'Kritik hilft allen, die sie spielen, bis jemand ausschert: Eine einzige Negativkampagne holt sich alle Punkte.',
  'Opozícia sa preto dohaduje rovnako ako koalícia, a rovnako môže podviesť.':
    'Deshalb spricht sich die Opposition genauso ab wie die Koalition und kann genauso betrügen.',
  'Krok 3: poslanecké grémium': 'Schritt 3: Ältestenrat',
  'Na hlasovanie idú iba sľuby s plným počtom poslancov. Poradie určuje premiér, teraz teda ty.':
    'Zur Abstimmung kommen nur voll besetzte Versprechen. Die Reihenfolge legt der Premier fest, jetzt also du.',
  'Zvyčajne sa oplatí dať vlastné sľuby dopredu, kým máš istú podporu partnera.':
    'Meist lohnt es sich, die eigenen Versprechen nach vorn zu stellen, solange die Unterstützung der Koalition sicher ist.',
  'Šípkami uprav poradie a potvrď ho.': 'Ändere die Reihenfolge mit den Pfeilen und bestätige sie.',
  'Najprv potvrď poradie hlasovania.': 'Bestätige zuerst die Reihenfolge der Abstimmung.',
  Hlasovanie: 'Abstimmung',
  'Krok 4: parlament hlasuje. Každá strana hlasuje všetkými svojimi poslancami naraz a treba ich aspoň 8.':
    'Schritt 4: Das Parlament stimmt ab. Jede Partei stimmt mit allen Abgeordneten auf einmal, mindestens 8 sind nötig.',
  'Poslanci zo sľubu sa po hlasovaní vracajú svojim stranám.': 'Die Abgeordneten vom Versprechen kehren nach der Abstimmung zu ihren Parteien zurück.',
  'Počas hlasovania sa nediskutuje. V online hre máš na hlas 10 sekúnd, kto nestihne, tomu sa ráta NIE.':
    'Während der Abstimmung wird nicht diskutiert. Im Online-Spiel hast du 10 Sekunden, danach zählt deine Stimme als NEIN.',

  // Chapter 6: government in the opposition
  'Rok 2: skús si opozíciu': 'Jahr 2: Probier die Opposition aus',
  'Pre ukážku si teraz vymeníme roly. Vládnu Lucia, Štefan a Nina, tvoja strana je v opozícii.':
    'Im Beispiel tauschen wir jetzt die Rollen. Es regieren Lucia, Štefan und Nina, deine Partei ist in der Opposition.',
  'V skutočnej hre sa roly po zostavení koalície už nemenia.': 'Im echten Spiel ändern sich die Rollen nach der Koalitionsbildung nicht mehr.',
  'Karty opozície': 'Oppositionskarten',
  'Antikampaň ti dá bod za každého poslanca, ktorého na ňu položíš. V opozícii je teraz iba tvoja strana, takže ti ju nikto nezruší.':
    'Negativkampagne bringt dir einen Punkt pro Abgeordnetem, den du daraufsetzt. In der Opposition ist jetzt nur deine Partei, also kann sie dir niemand aufheben.',
  'Kritika bez ďalšieho kritika body nedá, zato odstráni 1 cudzieho poslanca. Ak tým zablokuješ hotový sľub, súper príde o body.':
    'Eine einzelne Kritik bringt keine Punkte, entfernt aber 1 fremden Abgeordneten. Blockierst du damit ein fertiges Versprechen, entgehen den Gegnern Punkte.',
  'Sľuby môžeš pripravovať aj v opozícii, na schválenie však potrebuješ hlasy ostatných.':
    'Versprechen kannst du auch in der Opposition vorbereiten, für die Annahme brauchst du aber die Stimmen der anderen.',
  'Na sľub sa dá pridať 1 poslanec za rok, veľké sľuby preto rastú postupne.':
    'Pro Jahr kommt nur 1 Abgeordneter auf ein Versprechen, große wachsen deshalb Schritt für Schritt.',
  'Štefan je teraz v koalícii, kartu opozície preto nemá.': 'Štefan ist jetzt in der Koalition und hat deshalb keine Oppositionskarte.',
  'Rozdelené majú všetci súperi, čaká sa už iba na tvoju stranu.': 'Alle Gegner haben ihre Abgeordneten verteilt, nur deine Partei fehlt noch.',
  'Zahraj kartu opozície': 'Spiele eine Oppositionskarte',
  'Tlačidlom ⇄ prepneš medzi Antikampaňou a Kritikou, tlačidlom + pridáš poslanca. Vyber si, čo chceš vyskúšať.':
    'Mit ⇄ wechselst du zwischen Negativkampagne und Kritik, mit + setzt du einen Abgeordneten ein. Probier aus, was dich interessiert.',
  'Nezabudni pridať po 1 poslancovi aj na vlastné sľuby, nech ich do 4. roka stihneš.':
    'Vergiss nicht, auch auf deine eigenen Versprechen je 1 Abgeordneten zu setzen, damit du sie bis zum 4. Jahr schaffst.',
  'Daj na kartu opozície aspoň 1 poslanca a klikni na Hotovo.': 'Setze mindestens 1 Abgeordneten auf die Oppositionskarte und klicke auf Fertig.',
  'Najprv daj aspoň 1 poslanca na kartu opozície.': 'Setze zuerst mindestens 1 Abgeordneten auf die Oppositionskarte.',
  'V tejto ukážke pripravuj iba vlastné sľuby.': 'Bereite in diesem Beispiel nur eigene Versprechen vor.',
  'Teraz rozdeľuj poslancov.': 'Verteile jetzt deine Abgeordneten.',
  'Odstráň poslanca': 'Entferne einen Abgeordneten',
  'Kritika ti teraz dovolí odstrániť jedného cudzieho poslanca. Najviac zabolí na sľube, ktorý je už hotový: tento rok sa o ňom hlasovať nebude.':
    'Mit Kritik darfst du jetzt einen fremden Abgeordneten entfernen. Am meisten schmerzt es bei einem fertigen Versprechen: Darüber wird dieses Jahr nicht abgestimmt.',
  'Vyber poslanca, ktorého odstrániš.': 'Wähle den Abgeordneten, den du entfernst.',
  'Najprv vyber poslanca.': 'Wähle zuerst einen Abgeordneten.',
  'Výsledok brífingu': 'Ergebnis des Pressebriefings',
  'Antikampaň ti priniesla {points}.': 'Negativkampagne hat dir {points} gebracht.',
  'Osamotená Kritika body neprináša.': 'Einzelne Kritik bringt keine Punkte.',
  'Sľub {card} tento rok na hlasovanie nejde.': 'Das Versprechen {card} kommt dieses Jahr nicht zur Abstimmung.',
  'Zo sľubu {card} odišiel jeden poslanec, súper ho musí o rok pridať znova.':
    'Das Versprechen {card} hat einen Abgeordneten verloren, der nächstes Jahr ersetzt werden muss.',
  'Rozloženie sľubov sa nemení, hlasovať sa bude o všetkých hotových.': 'An den Versprechen ändert sich nichts, über alle fertigen wird abgestimmt.',
  'Poradie určuje niekto iný': 'Jemand anderes legt die Reihenfolge fest',
  'Premiérom je teraz Lucia, a tak o poradí hlasovania nerozhoduješ. Lucia {what}':
    'Premier ist jetzt Lucia, über die Reihenfolge entscheidest du also nicht. Lucia {what}',
  'O hlasoch sa dá vyjednávať až do začiatku hlasovania.': 'Über Stimmen lässt sich verhandeln, bis die Abstimmung beginnt.',
  'Hlasuje aj opozícia, a za sľuby vo svojom smere získava body rovnako ako koalícia.':
    'Auch die Opposition stimmt ab und bekommt für Versprechen in ihrer Richtung genauso Punkte wie die Koalition.',

  // Chapter 7: free years
  'Posledné dva roky sú na tebe': 'Die letzten zwei Jahre gehören dir',
  'Teraz už poznáš všetky kroky. Roky 3 a 4 odohraj bez pokynov, dostaneš už iba rady.':
    'Du kennst jetzt alle Schritte. Spiele die Jahre 3 und 4 ohne Anleitung, du bekommst nur noch Tipps.',
  'V ktorej role chceš pokračovať?': 'In welcher Rolle willst du weiterspielen?',
  'V koalícii': 'In der Koalition',
  'V opozícii': 'In der Opposition',
  'Preskočiť na záver': 'Zum Schluss springen',
  '{who} ho prijíma {state}.': '{who} nimmt es an {state}.',
  '{who} ho odmieta.': '{who} lehnt es ab.',
  'Sleduj, akú kartu zahrá.': 'Achte darauf, welche Karte gespielt wird.',
  'Rok {year}: {what}': 'Jahr {year}: {what}',
  'tlačový brífing': 'Pressebriefing',
  'Poradie určuje {who}': '{who} legt die Reihenfolge fest',
  '{who} vyberá poslanca': '{who} wählt einen Abgeordneten',
  '{who} odpovedá na ponuku': '{who} antwortet auf ein Angebot',
  '{who} rozdeľuje poslancov': '{who} verteilt Abgeordnete',
  'Koniec hry: vyhrávaš!': 'Spielende: Du gewinnst!',
  'Koniec hry: {n}. miesto': 'Spielende: Platz {n}',
  'Tvoja strana má {points}: za poslancov {seats}, za vlastné sľuby {own}, za hlasovanie {votes}, za opozíciu {opposition}.':
    'Deine Partei hat {points}: {seats} für Abgeordnete, {own} für eigene Versprechen, {votes} für Abstimmungen, {opposition} für die Opposition.',
  'Tri rady na záver: každý volič je bod aj poslanec na 4 roky. Veľké sľuby začni pripravovať hneď v 1. roku. Hlasuj ÁNO, iba keď ti to prinesie body alebo protislužbu.':
    'Drei Tipps zum Schluss: Jeder Wähler ist ein Punkt und ein Abgeordneter für 4 Jahre. Beginne große Versprechen gleich im 1. Jahr. Stimme nur JA, wenn es dir Punkte oder eine Gegenleistung bringt.',
  Výbory: 'Ausschüsse',
  'Čaká sa na ostatné strany.': 'Warten auf die anderen Parteien.',
  '{who} chce prísť na tvoj sľub {card}. Prijmi, ak bude sľub vďaka tomu skôr hotový: tvoje body za vlastných poslancov ostanú.':
    '{who} möchte bei deinem Versprechen {card} helfen. Nimm an, wenn es dadurch früher fertig wird: Die Punkte für deine eigenen Abgeordneten behältst du.',
  'Rok {year}: výbory': 'Jahr {year}: Ausschüsse',
  'Do konca hry ešte stihneš: {cards}.': 'Bis zum Spielende schaffst du noch: {cards}.',
  'Vlastné sľuby už bez pomoci nestihneš, skús pomôcť sľubom vo svojom smere.':
    'Eigene Versprechen schaffst du ohne Hilfe nicht mehr. Hilf bei Versprechen in deiner Richtung.',
  'Voľných poslancov daj na kartu opozície, Antikampaň ti dá bod za každého.':
    'Setze freie Abgeordnete auf die Oppositionskarte: Negativkampagne bringt dir für jeden einen Punkt.',
  'Mysli aj na hlasy: sľub podporí partner alebo strana s rovnakou farbou.':
    'Denk auch an die Stimmen: Die Koalition oder eine Partei mit gleicher Farbe wird ein Versprechen unterstützen.',
  'Keď skončíš, klikni na Hotovo.': 'Wenn du so weit bist, klicke auf Fertig.',
  'Vyber poslanca, ktorého odstrániš. Najviac zabolí na hotovom sľube.':
    'Wähle den Abgeordneten, den du entfernst. Am meisten schmerzt es bei einem fertigen Versprechen.',
  'Pozri si, čo hrala opozícia a ktoré sľuby zasiahla.': 'Sieh dir an, was die Opposition gespielt und welche Versprechen sie getroffen hat.',
  'Tento rok nie je pripravený žiadny sľub, hlasovať sa nebude.': 'Dieses Jahr ist kein Versprechen fertig, es wird nicht abgestimmt.',
  'Poradie hlasovania určuješ ty. Svoje sľuby daj dopredu.': 'Die Reihenfolge der Abstimmung legst du fest. Stell deine Versprechen nach vorn.',
  'Poradie hlasovania určuje premiér.': 'Die Reihenfolge der Abstimmung legt der Premier fest.',
  'Čaká sa na ostatné hlasy.': 'Warten auf die anderen Stimmen.',
};
