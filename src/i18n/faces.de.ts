// German texts printed on the cards. `|` marks where a line of the title breaks on the card.

import type { FaceTexts } from './faces';
import { byCard } from './titles';

/** Names of the playing cards 1–8 of each deck. */
const TITLES = byCard({
  socialisti: [
    'Wahlkampf auf|dem Dorffest',
    'Gulasch gratis',
    'Verklärte|Erinnerung',
    'Schluss mit|zweierlei Maß',
    'Galaabend|der Partei',
    'Dreizehnte|Monatsrente',
    'Krankenhaus|in jeder|Stadt',
    'Förderung von|Sportstätten',
  ],
  kolektivisti: [
    'Feiern zum|Tag der Arbeit',
    'Rückhalt der|Gewerkschaft',
    'Besuch in|der Fabrik',
    'Streik der|Belegschaft',
    'Pendeln|zur Arbeit',
    'Kostenlos|Bahn fahren',
    'Höherer|Mindestlohn',
    'Förderung|lokaler|Lebensmittel',
  ],
  centristi: [
    'Radiodebatte',
    'Werbung|im Internet',
    'Wahlumfrage',
    'Kritik auf|Social Media',
    'Wahlschein',
    'Haushalts-|sanierung mit|Fachleuten',
    'Zeitplan|für den|Autobahnbau',
    'Dokumente|im Handy',
  ],
  individualisti: [
    'Vorwahlen',
    'Wahlkampf|in den Städten',
    'Parteitag',
    'Investigativ-|journalist',
    'Koalitions-|gespräche',
    'Einführung|der Flat Tax',
    'Arzttermin|gegen|Aufpreis',
    'Weniger|Abgaben für|Kleinbetriebe',
  ],
  kapitalisti: [
    'Soziale|Unternehmens-|verantwortung',
    'Starke|Aktienmärkte',
    'Hackathon',
    'Privates|Massenmedium',
    'Kartell-|absprache',
    'Aus für die|staatliche|Krankenkasse',
    'Private|Gefängnisse',
    'Keine Steuern|auf Krypto-|handel',
  ],
  nacionalisti: [
    'Besuch im|Nationalpark',
    'Folklorefest',
    'Olympia-|medaille',
    'Jeder Bruder|für seinen|Bruder',
    'Patriotismus',
    'Stärkerer|Grenzschutz',
    'Förderung der|nationalen|Kultur',
    'Gutscheine|für Urlaub|im Inland',
  ],
  teokrati: [
    'Wallfahrt',
    'Marsch für|das Leben',
    'Segen',
    'Standpauke|vom Pfarrer',
    'Uneheliches|Kind',
    'Strengere|Abtreibungs-|politik',
    'Steuervorteile|für Ehepaare|mit Kindern',
    'Renovierung|der Kirchen',
  ],
  umierneni: [
    'Werbe-|geschenke',
    'Werbung|auf Bussen',
    'Unerwartetes|Ereignis',
    'Ungeplante|Ausgaben',
    'Nichtwähler',
    'Reform des|Schulsystems',
    'Förderung|von Jugend-|vereinen',
    'Eltern bei|ihren Kindern|im Krankenhaus',
  ],
  humanisti: [
    'Regenbogen-|parade',
    'Mehr Frauen|in der Politik',
    'TikTok-Profil',
    'Protest der|Studierenden',
    'Cancel Culture',
    'Trennung|von Kirche|und Staat',
    'Eingetragene|Partner-|schaften',
    'Abschaffung|von Jagd-|revieren',
  ],
  futuristi: [
    'Rede auf|der Konferenz',
    'Müllsammeln|in der Natur',
    'Meme',
    'Klimastreik',
    'Debatte mit|Forschenden',
    'Verpflichtung|zur Klima-|neutralität',
    'Sterbehilfe|legalisieren',
    'Förderung|für grüne|Technologien',
  ],
});

export const FACES_DE: FaceTexts = {
  titles: TITLES,
  activity: 'Aktivität',
  promise: 'Versprechen',
  opposition: {
    label: 'Oppositions-|aktivität',
    kritika: {
      title: 'Konstruktive|Kritik',
      text: 'Entferne <r>1 Abgeordneten</r> deiner Wahl von einem Versprechen in Vorbereitung.|Wählen alle anderen Oppositionsparteien (mind. 1) <i>Konstruktive Kritik</i>, erhältst du <y>1 Punkt</y> für jeden deiner Abgeordneten auf dieser Aktivität.',
    },
    antikampan: {
      title: 'Negativ-|kampagne',
      text: 'Erhalte <y>1 Punkt</y> für jeden Abgeordneten anderer Oppositionsparteien, die <i>Konstruktive Kritik</i> spielen.|Spielt sonst niemand <i>Negativkampagne</i>, erhältst du <y>1 Punkt</y> für jeden deiner Abgeordneten auf dieser Aktivität.',
    },
  },
  yes: 'Ja',
  no: 'Nein',
  helper: {
    title: 'Wahlkampf',
    text: [
      ['<b>In deinem Zug:</b>', '1.  Spiele 1 Karte aus der Hand', '2.  Ziehe eine Karte'],
      ['<b>Wähler gewinnen</b> = <i>setze eine Figur auf ein leeres Feld in deinem politischen Spektrum</i>'],
      ['<b>Wähler überzeugen</b> = <i>ersetze eine fremde Figur in deinem Spektrum durch eine eigene</i>'],
      ['<b>Der Wahlkampf endet, sobald der 15. Wähler auf dem Spielplan steht.</b>'],
    ],
  },
  board: {
    K: ['Konservativ', '(traditionelle Werte bewahren)'],
    P: ['Progressiv', '(Werte im Wandel)'],
    L: ['Links', '(Gleichheit in der Gesellschaft)'],
    R: ['Rechts', '(Freiheit des Einzelnen)'],
  },
  goal: {
    seats: 'Erhalte 1 politischen Punkt für jeden deiner gewählten Abgeordneten.',
    own: 'Erhalte N Punkte für jeden deiner Abgeordneten, der an deinem erfüllten Versprechen beteiligt war (N ist sein Wert).',
    gain: 'Erhalte N Punkte für jedes erfüllte {dirs} Versprechen anderer Parteien, für das du gestimmt hast (N ist sein Wert).',
    lose: 'Verliere N Punkte für jedes erfüllte {dirs} Versprechen anderer Parteien, für das du gestimmt hast (N ist sein Wert).',
    or: ' oder ',
    dirs: { L: 'linke', R: 'rechte', K: 'konservative', P: 'progressive', CE: '', US: '' },
    axes: { K: 'Konservativ', P: 'Progressiv', L: 'Links', R: 'Rechts' },
  },
  quotes: '„“',
  people: {
    'CE-K': {
      name: 'Milan Rastislav Štefánik',
      post: 'Kriegsminister der Tschechoslowakei',
      quote:
        'Demokratie heißt, vor dem Handeln zu bedenken, ob man nicht dem Nächsten, der Familie, der Nation, der Gesellschaft schadet. Sie heißt, seine Leidenschaften zu beherrschen, nicht zu reden, sondern Probleme zu lösen.',
    },
    'CE-P': {
      name: 'Tomáš Garrigue Masaryk',
      post: 'Präsident der Tschechoslowakei',
      quote:
        'Demokratie ist nicht nur eine Staatsform, nicht nur das, was in Verfassungen steht; Demokratie ist eine Lebensanschauung, sie beruht auf dem Vertrauen in die Menschen, in die Menschlichkeit und in die Menschheit, und es gibt kein Vertrauen ohne Liebe, keine Liebe ohne Vertrauen.',
    },
    'L-K': {
      name: 'Michal Kováč',
      post: 'Präsident der Slowakei',
      quote:
        'Der Präsident bleibt bis zum Ende im Dienst der Nation und der Bürger der Republik. Er bleibt dem Gelöbnis treu, für das Wohl der slowakischen Nation, der nationalen Minderheiten und ethnischen Gruppen zu sorgen und die Verfassung und die übrigen Gesetze zu wahren und zu verteidigen.',
    },
    'L-P': {
      name: 'Zuzana Čaputová',
      post: 'Präsidentin der Slowakei',
      quote:
        'Unser natürlicher, lebensnotwendiger Kitt müssen Solidarität, Toleranz, Gerechtigkeit und Verantwortung bleiben. Für uns selbst, unsere Gemeinschaft, für die Slowakei.',
    },
    'L-US': {
      name: 'Alexander Dubček',
      post: 'Erster Sekretär des ZK der KSČ',
      quote:
        'Ich denke, was ein sicherer Arbeitsplatz bedeutet, versteht jeder Mensch, der nicht sehr reich geboren wurde. Arbeit sichert den Lebensunterhalt. Freiheit verliert ihren Sinn, wenn einem Menschen die grundlegenden Mittel fehlen, sie zu nutzen.',
    },
    'R-K': {
      name: 'Pavol Hrušovský',
      post: 'Präsident des slowakischen Parlaments',
      quote:
        'Heute haben wir die Pflicht, etwas zu schaffen. Ein Bild dessen zu schaffen, was tief in uns, in unseren Vorfahren, in unserem Land geschrieben steht. Und auf dieser Grundlage die Slowakei selbstbewusst als Land vorzustellen, das bereit ist, die Entwicklung Europas und das Weltgeschehen zu beeinflussen.',
    },
    'R-P': {
      name: 'Iveta Radičová',
      post: 'Premierministerin der Slowakei',
      quote:
        'Keine Regierung kann glaubwürdig sein, wenn sie nicht hilft, die Krise der Moral zu lösen, und wenn nicht einmal Politiker die Regeln einhalten. Unsere Politiker werden die Regeln einhalten. Vertrauen ist nämlich vor allem eine Frage der Moral, die sich dann auch auf das Funktionieren der Wirtschaft auswirkt.',
    },
    'R-US': {
      name: 'Mikuláš Dzurinda',
      post: 'Premierminister der Slowakei',
      quote:
        'Ich würde allen dieses großartige Gefühl von Freude und Stolz wünschen, wenn man draußen in der Welt unseren erfolgreichen Managern, Wissenschaftlern, Künstlern oder Sportlern begegnet. Da wird einem erst richtig bewusst, welches Kapital in unseren Menschen steckt und dass wir kein Recht haben, es zu vergeuden.',
    },
  },
};
