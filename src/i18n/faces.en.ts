// English texts printed on the cards. `|` marks where a line of the title breaks on the card.

import type { OrientationId } from '@/engine/orientations';
import type { FaceTexts } from './faces';

/** Names of the playing cards 1–8 of each deck. */
const TITLES: Record<OrientationId, [string, string, string, string, string, string, string, string]> = {
  socialisti: [
    'Village feast|campaign',
    'Free goulash',
    'Rose-tinted|nostalgia',
    'No double|standards',
    'Party|gala night',
    'Thirteenth|pensions',
    'A hospital|in every town',
    'Sports venue|grants',
  ],
  kolektivisti: [
    'Labour Day|celebrations',
    'Trade union|support',
    'Factory visit',
    'Workers’|strike',
    'Commuting|to work',
    'Free|train travel',
    'Higher|minimum wage',
    'Support for|local food|producers',
  ],
  centristi: [
    'Radio debate',
    'Online|advertising',
    'Opinion poll',
    'Social media|criticism',
    'Voter card',
    'Expert budget|consolidation',
    'Motorway|construction|schedule',
    'Documents|on your phone',
  ],
  individualisti: [
    'Primaries',
    'City campaign',
    'Party congress',
    'Investigative|journalist',
    'Coalition talks',
    'Introducing|a flat tax',
    'Doctor’s|appointment|for a fee',
    'Lower levies|for small|businesses',
  ],
  kapitalisti: [
    'Corporate|social|responsibility',
    'Strong|stock markets',
    'Hackathon',
    'Private|mass medium',
    'Cartel|agreement',
    'Abolishing|the state|health insurer',
    'Private|prisons',
    'No tax on|cryptocurrency|trading',
  ],
  nacionalisti: [
    'National|park visit',
    'Folklore|festival',
    'Olympic medal',
    'Every brother|for his brother',
    'Patriotism',
    'Stronger|border|protection',
    'Support for|national|culture',
    'Domestic|holiday|vouchers',
  ],
  teokrati: [
    'Religious|pilgrimage',
    'March for Life',
    'Blessing',
    'A word from|the priest',
    'Child out|of wedlock',
    'Stricter|abortion|policy',
    'Tax relief for|married couples|with children',
    'Church|renovation',
  ],
  umierneni: [
    'Promotional|items',
    'Advertising|on buses',
    'Unexpected|event',
    'Unplanned|expenses',
    'Non-voter',
    'School system|reform',
    'Support for|youth clubs',
    'Parents with|their children|in hospital',
  ],
  humanisti: [
    'Rainbow Pride',
    'More women|in politics',
    'TikTok profile',
    'Student|protest',
    'Cancel culture',
    'Separation|of church|and state',
    'Registered|partnerships',
    'Abolishing|hunting|grounds',
  ],
  futuristi: [
    'Conference|speech',
    'Nature|clean-up',
    'Meme',
    'Climate strike',
    'Debate with|scientists',
    'Commitment to|climate|neutrality',
    'Legalising|euthanasia',
    'Subsidies for|green|technologies',
  ],
};

export const FACES_EN: FaceTexts = {
  titles: Object.fromEntries(Object.entries(TITLES).flatMap(([deck, names]) => names.map((name, i) => [`${deck}-${i + 1}`, name]))),
  activity: 'Activity',
  promise: 'Promise',
  opposition: {
    label: 'Opposition|activity',
    kritika: {
      title: 'Constructive|criticism',
      text: 'Remove <r>1 MP</r> from any promise in preparation, of your choice.|If all other opposition parties (at least 1) choose <i>Constructive criticism</i>, gain <y>1 point</y> for each of your MPs on this activity.',
    },
    antikampan: {
      title: 'Negative|campaign',
      text: 'Gain <y>1 point</y> for each MP of other opposition players who play <i>Constructive criticism</i>.|If nobody else plays <i>Negative campaign</i>, gain <y>1 point</y> for each of your MPs on this activity.',
    },
  },
  yes: 'Yes',
  no: 'No',
  helper: {
    title: 'Election|campaign',
    text: [
      ['<b>On your turn:</b>', '1.  Play 1 card from your hand', '2.  Draw a card'],
      ['<b>Gain a voter</b> = <i>place a figure on an empty space in your political spectrum</i>'],
      ['<b>Convince a voter</b> = <i>replace another player’s figure in your spectrum with your own</i>'],
      ['<b>The campaign ends when the 15th voter is placed on the board.</b>'],
    ],
  },
  board: {
    K: ['Conservative', '(preserving traditional values)'],
    P: ['Progressive', '(evolving values)'],
    L: ['Left-wing', '(equality in society)'],
    R: ['Right-wing', '(individual freedom)'],
  },
  goal: {
    seats: 'Gain 1 political point for each of your elected MPs.',
    own: 'Gain N political points for each of your MPs who worked on your fulfilled promise (N is the promise’s value).',
    gain: 'Gain N political points for each fulfilled {dirs} promise of other parties that you voted for (N is the promise’s value).',
    lose: 'Lose N political points for each fulfilled {dirs} promise of other parties that you voted for (N is the promise’s value).',
    or: ' or ',
    dirs: { L: 'left-wing', R: 'right-wing', K: 'conservative', P: 'progressive', CE: '', US: '' },
    axes: { K: 'Conservative', P: 'Progressive', L: 'Left-wing', R: 'Right-wing' },
  },
  people: {
    'CE-K': {
      name: 'Milan Rastislav Štefánik',
      post: 'Minister of War of Czechoslovakia',
      quote:
        'Democracy means thinking before you act, whether you are not harming your neighbour, your family, your nation, society. It means mastering your passions, not talking but solving problems.',
    },
    'CE-P': {
      name: 'Tomáš Garrigue Masaryk',
      post: 'President of Czechoslovakia',
      quote:
        'Democracy is not only a form of state, not only what is written in constitutions; democracy is a view of life, it rests on trust in people, in humanity and in humankind, and there is no trust without love, no love without trust.',
    },
    'L-K': {
      name: 'Michal Kováč',
      post: 'President of Slovakia',
      quote:
        'The President will serve the nation and the citizens of the republic to the end, true to the oath to care for the well-being of the Slovak nation, national minorities and ethnic groups, and to uphold and defend the constitution and other laws.',
    },
    'L-P': {
      name: 'Zuzana Čaputová',
      post: 'President of Slovakia',
      quote:
        'Solidarity, tolerance, justice and responsibility must remain our natural bond, the one we need to live. For ourselves, our community, for Slovakia.',
    },
    'L-US': {
      name: 'Alexander Dubček',
      post: 'First Secretary of the Communist Party of Czechoslovakia',
      quote:
        'I think everybody who was not born very rich understands what a secure job means. A job provides a livelihood. Freedom loses its meaning when a person lacks the basic means to exercise it.',
    },
    'R-K': {
      name: 'Pavol Hrušovský',
      post: 'Speaker of the Slovak Parliament',
      quote:
        'Now it is our duty to start creating. To create a picture of what is written deep within us, in our ancestors, in our country. And on that basis to present Slovakia with confidence as a country ready to influence Europe and world events.',
    },
    'R-P': {
      name: 'Iveta Radičová',
      post: 'Prime Minister of Slovakia',
      quote:
        'No government can be credible when it does not help to solve a crisis of morality and when not even politicians keep the rules. Our politicians will keep the rules. Trust is above all a matter of morality, which then shows in how the economy works.',
    },
    'R-US': {
      name: 'Mikuláš Dzurinda',
      post: 'Prime Minister of Slovakia',
      quote:
        'I would wish everybody that wonderful feeling of joy and pride when you meet our successful manager, scientist, artist or athlete out in the world. You fully realise what capital there is in our people and that we have no right to waste it.',
    },
  },
};
