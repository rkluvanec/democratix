/** Slovak plural: 1 poslanec, 2–4 poslanci, 0 and 5+ poslancov. */
export const plural = (n: number, one: string, few: string, many: string) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);

export const poslanci = (n: number) => `${n} ${plural(n, 'poslanec', 'poslanci', 'poslancov')}`;
/** Accusative: 1 voliča, 2+ voličov. */
export const volicov = (n: number) => `${n} ${n === 1 ? 'voliča' : 'voličov'}`;
