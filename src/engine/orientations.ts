// Political orientations, colours and board spectra.

export type Axis = 'econ' | 'social';
/** Direction tag. L = ľavica (red), R = pravica (green), CE = centristi (grey, econ),
 *  K = konzervatívni (blue), P = progresívni (yellow), US = umiernení (grey, social). */
export type Dir = 'L' | 'CE' | 'R' | 'K' | 'US' | 'P';

export type OrientationId =
  | 'socialisti'
  | 'kolektivisti'
  | 'centristi'
  | 'individualisti'
  | 'kapitalisti'
  | 'nacionalisti'
  | 'teokrati'
  | 'umierneni'
  | 'humanisti'
  | 'futuristi';

export interface Orientation {
  id: OrientationId;
  name: string;
  axis: Axis;
  dir: Dir;
  /** Base orientations are the only ones drawn in a 3-player game. */
  base: boolean;
  /** Motto printed on the orientation card. */
  motto: string;
}

export const ORIENTATIONS: Record<OrientationId, Orientation> = {
  socialisti: { id: 'socialisti', name: 'Socialisti', axis: 'econ', dir: 'L', base: true,
    motto: 'Veríme, že štát by mal zabezpečiť základné potreby všetkých a spravodlivo prerozdeľovať bohatstvo.' },
  kolektivisti: { id: 'kolektivisti', name: 'Kolektivisti', axis: 'econ', dir: 'L', base: false,
    motto: 'Presadzujeme spoločné vlastníctvo a komunitnú spoluprácu, lebo solidarita je dôležitejšia než súťaž.' },
  centristi: { id: 'centristi', name: 'Centristi', axis: 'econ', dir: 'CE', base: true,
    motto: 'Veríme v rovnováhu štátu a trhu, chceme spojiť efektívne hospodárenie so sociálnou ochranou.' },
  individualisti: { id: 'individualisti', name: 'Individualisti', axis: 'econ', dir: 'R', base: true,
    motto: 'Chceme ekonomickú slobodu, lebo veríme, že každý má právo rozhodovať o svojom majetku.' },
  kapitalisti: { id: 'kapitalisti', name: 'Kapitalisti', axis: 'econ', dir: 'R', base: false,
    motto: 'Veríme, že trh a súkromné podnikanie prirodzene vedú k rastu a zvyšovaniu životnej úrovne.' },
  nacionalisti: { id: 'nacionalisti', name: 'Nacionalisti', axis: 'social', dir: 'K', base: true,
    motto: 'Chránime národnú kultúru a suverenitu, lebo veríme, že národ má právo brániť svoju identitu.' },
  teokrati: { id: 'teokrati', name: 'Teokrati', axis: 'social', dir: 'K', base: false,
    motto: 'Chceme, aby bola spoločnosť postavená na náboženských hodnotách, ktoré ju ochraňujú.' },
  umierneni: { id: 'umierneni', name: 'Umiernení', axis: 'social', dir: 'US', base: true,
    motto: 'Vyvažujeme tradície s modernými hodnotami tak, aby neohrozili stabilitu spoločnosti.' },
  humanisti: { id: 'humanisti', name: 'Humanisti', axis: 'social', dir: 'P', base: true,
    motto: 'Veríme v rovnosť všetkých ľudí, občianske práva a otvorenú, tolerantnú spoločnosť.' },
  futuristi: { id: 'futuristi', name: 'Futuristi', axis: 'social', dir: 'P', base: false,
    motto: 'Chceme modernizovať spoločnosť cez vedu, inovácie a efektívne riešenia namiesto ideológií.' },
};

export const ECON_IDS = Object.values(ORIENTATIONS).filter((o) => o.axis === 'econ').map((o) => o.id);
export const SOCIAL_IDS = Object.values(ORIENTATIONS).filter((o) => o.axis === 'social').map((o) => o.id);

export const OPPOSITE: Partial<Record<Dir, Dir>> = { L: 'R', R: 'L', K: 'P', P: 'K' };
export const isCenter = (d: Dir) => d === 'CE' || d === 'US';

/** Colour combination of a party = (econ dir, social dir). */
export interface Combo {
  econ: 'L' | 'CE' | 'R';
  social: 'K' | 'US' | 'P';
}
export const comboKey = (c: Combo) => `${c.econ}-${c.social}`;
export const isFullCenter = (c: Combo) => c.econ === 'CE' && c.social === 'US';

/** Party (goal card) name, e.g. "Konzervatívna ľavica". */
export function comboName(c: Combo): string {
  const econ = { L: 'ľavica', CE: 'stred', R: 'pravica' }[c.econ];
  const social = { K: 'Konzervatívna', US: 'Umiernená', P: 'Progresívna' }[c.social];
  if (c.econ === 'CE') return { K: 'Konzervatívny stred', US: 'Stred', P: 'Progresívny stred' }[c.social];
  return `${social} ${econ}`;
}

// ---------------------------------------------------------------------------
// Board: 5x5 grid. Row 0 = konzervatívny smer (top), row 4 = progresívny (bottom).
// Col 0 = ľavicový smer (left), col 4 = pravicový (right). Cell index = r*5+c.
// ---------------------------------------------------------------------------
export const BOARD_SIZE = 5;
export const CELL_COUNT = BOARD_SIZE * BOARD_SIZE;
export const cellIndex = (r: number, c: number) => r * BOARD_SIZE + c;
export const cellRC = (i: number) => ({ r: Math.floor(i / BOARD_SIZE), c: i % BOARD_SIZE });

/**
 * Spectrum of a combo: 15 cells.
 * - one non-centre axis: 3x5 rectangle on that half of the board,
 * - two non-centre axes: diagonal half (5+4+3+2+1) in that corner.
 */
export function spectrum(c: Combo): number[] {
  const out: number[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      // distance from the party's edge along each axis (0..4)
      const dc = c.econ === 'L' ? col : c.econ === 'R' ? 4 - col : null;
      const dr = c.social === 'K' ? r : c.social === 'P' ? 4 - r : null;
      let inside: boolean;
      if (dc !== null && dr !== null) inside = dc + dr <= 4;
      else if (dc !== null) inside = dc <= 2;
      else if (dr !== null) inside = dr <= 2;
      else inside = false;
      if (inside) out.push(cellIndex(r, col));
    }
  }
  return out;
}

/**
 * Default goal-card scoring: gain for promises matching own non-centre dirs,
 * lose for opposite dirs. Centre axes neither gain nor lose.
 * Real goal-card data can override this per combo.
 */
export interface GoalCard {
  combo: Combo;
  gain: Dir[];
  lose: Dir[];
}
export function defaultGoal(c: Combo): GoalCard {
  const gain: Dir[] = [];
  const lose: Dir[] = [];
  for (const d of [c.econ, c.social] as Dir[]) {
    if (isCenter(d)) continue;
    gain.push(d);
    lose.push(OPPOSITE[d]!);
  }
  return { combo: c, gain, lose };
}
