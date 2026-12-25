import { MATERIAL_OT, TSENI, type Dobavka, type OtDo, type Ploskost, type RedTsena } from '@/data/tseni';
import { FORMI, type Desen, type Forma, type Skitsa } from './skitsa';

/** Колко от всяко нещо има в мебелта. Мерките са като в чертежа (skitsaChertezh.ts), там са и 60 см дълбочина. */
function quantities({ forma, razmeri }: Pick<Skitsa, 'forma' | 'razmeri'>): [RedTsena, number][] {
  const [a, b, c] = razmeri.map((cm) => cm / 100) as [number, number, number];
  const all: Record<Forma, () => [RedTsena, number][]> = {
    // Ъгълът се брои и по двете стени, както го смятат производителите: ъгловите шкафове са най-скъпите
    prava: () => [['kuhnya', a]],
    uglova: () => [['kuhnya', a + b]],
    p: () => [['kuhnya', a + b + c]],
    ostrov: () => [['kuhnya', a + b]],
    'garderob-prav': () => [['garderob', a * b]],
    'garderob-nisha': () => [['garderob', a * b]],
    'garderob-uglov': () => [['garderob', (a + b - 0.6) * c]],
    'tv-shkaf': () => [['tvShkaf', a]],
    'tv-raftove': () => [['tvRaftove', a]],
    'tv-letvi': () => [['tvLetvi', a]],
    // Гардеробът в детската е висок 240 см и започва след бюрото или леглото
    'detska-byuro': () => [['garderob', (a - 0.6) * 2.4], ['byuro', b]],
    'detska-leglo': () => [['garderob', (a - 1.02) * 2.4], ['leglo', 1]],
    'detska-raftove': () => [['byuro', a], ['raftove', a]],
  };
  return all[forma]();
}

const sum = (parts: OtDo[]): OtDo => [parts.reduce((t, p) => t + p[0], 0), parts.reduce((t, p) => t + p[1], 0)];
const times = (range: OtDo | undefined, n: number): OtDo => (range ? [range[0] * n, range[1] * n] : [0, 0]);
const rowOf = (red: RedTsena): { tsvyat: OtDo } & Partial<Record<Ploskost | Dobavka, OtDo>> => TSENI[red];

/** Каква част от вратичките е във всяка част на мебелта. Плотът и корпусът нямат вратички. */
const fronts = (forma: Forma) => (FORMI[forma].mebel === 'kuhnya' ? [0.55, 0.45, 0] : [1, 0]);
/** Колко добавя материалът на една част към същата мебел от едноцветно ПДЧ */
export function materialPrice(m: Skitsa, part: number, desen: Desen | null): OtDo {
  const kind = desen ? MATERIAL_OT[desen] : 'tsvyat';
  // Десенът на плота не променя цената: тя идва от вида на плота
  if (kind === 'tsvyat' || (FORMI[m.forma].mebel === 'kuhnya' && part === 2)) return [0, 0];
  return sum(quantities(m).map(([red, n]) => {
    const row = rowOf(red);
    if (kind === 'desen') return times(row.desen, n);
    const share = fronts(m.forma)[part]!;
    const all = row[kind] ?? row.tsvyat;
    return [(all[0] - row.tsvyat[0]) * share * n, (all[1] - row.tsvyat[1]) * share * n];
  }));
}

/** Колко добавя едно допълнение към тази мебел */
export const extraPrice = (m: Skitsa, dobavka: Dobavka): OtDo => sum(quantities(m).map(([red, n]) => times(rowOf(red)[dobavka], n)));
export const priceOf = (mebeli: Skitsa[]): OtDo =>
  sum(mebeli.flatMap((m) => [...quantities(m).map(([red, n]) => times(rowOf(red).tsvyat, n)), ...m.deseni.map((d, part) => materialPrice(m, part, d)), ...m.dobavki.map((d) => extraPrice(m, d))]));

const number = (value: number, step: number) => String(Math.max(step, Math.round(value / step) * step)).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
/** „2 280 – 3 290 €“. До десетица, за да личи и малката разлика между два материала. */
export const formatPrice = ([from, to]: OtDo, step = 10) => `${number(from, step)}\u00a0–\u00a0${number(to, step)}\u00a0€`;
