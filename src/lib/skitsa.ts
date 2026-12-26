import type { Kategoriya } from '@/data/kategorii';
import { DOBAVKI, MATERIAL_OT, PLOSKOSTI, type Dobavka } from '@/data/tseni';

/**
 * Скицата от „Начертайте своите мебели“: какво може да се избере, как се записва и как се описва с думи.
 * Ползва се от чертежа, от формуляра и от сървъра. Рисуването е в skitsaChertezh.ts, а сметката в tsena.ts.
 */
export interface Stena { ime: string; min: number; max: number; nachalo: number }

/**
 * Всички материали от src/data/materiali.yaml: редът там и името с кода, както стоят в изречение.
 * Списъкът е отделен, за да не тегли браузърът целия файл. При разлика между двата билдът спира и казва коя е.
 */
export const DESENI = {
  'maslo-oreh': 'орех с масло',
  'kantri-med-7752': 'кънтри мед 7752',
  'k087-dark-rockford-hickory': 'Dark Rockford Hickory K087',
  'k689-natural-canella': 'Natural Canella K689',
  '6692-alpiyski-kesten': 'алпийски кестен 6692',
  '6660-dab-delano': 'дъб Делано 6660',
  '7785-dab-taros': 'дъб Тарос 7785',
  'dab-royal': 'дъб Роял',
  'rosi-6650': 'ROSI 6650',
  '6681-mramor-kalkuta': 'мрамор Калкута 6681',
  'svetlo-siv-marbal-glants': 'светло сив марбъл гланц',
  'k367-cream-navona': 'Cream Navona K367',
  '7743d-tamno-siv-beton': 'тъмно сив бетон 7743D',
  'k217-white-andromeda': 'White Andromeda K217',
  'rosi-3029a': 'ROSI 3029A',
  'k097-dusk-blue': 'Dusk Blue K097',
  'agt-3015a': 'AGT 3015A',
  'tsvyat-po-ral': 'цвят по RAL',
  '9014-krem': 'крем 9014',
  'agt-krem-mat': 'AGT крем мат',
  'k7045-hg-satin': 'HG Satin K7045',
  'byal-mat': 'бял мат',
  'byal-glants': 'бял гланц',
  'membrana-byal-mat': 'мембрана бял мат',
  '7760-edelvais': 'еделвайс 7760',
  '399-studio-sivo': 'студио сиво 399',
  'svetlo-sivo-supramat': 'светло сиво мат Supramat',
  'granitno-sivo-supramat': 'гранитно сиво мат Supramat',
  'agt-6022': 'AGT 6022',
} as const;
export type Desen = keyof typeof DESENI;

/** zoni: частите от мебелта, които се избират с отделен материал. Редът е редът в записа и в описанието. */
interface Mebel { ime: string; nuzhda: string; zoni: readonly string[] }
export const MEBELI = {
  kuhnya: { ime: 'Кухня', nuzhda: 'Кухня', zoni: ['Долен ред', 'Горен ред', 'Плот'] },
  garderob: { ime: 'Гардероб', nuzhda: 'Гардероб', zoni: ['Вратички', 'Корпус'] },
  tv: { ime: 'ТВ секция', nuzhda: 'ТВ секция', zoni: ['Вратички', 'Плот и детайли'] },
  detska: { ime: 'Спалня или детска', nuzhda: 'Спалня или детска стая', zoni: ['Вратички', 'Плот и детайли'] },
} as const satisfies Record<string, Mebel>;
export type VidMebel = keyof typeof MEBELI;

const VISOCHINA: Stena = { ime: 'Височина', min: 200, max: 280, nachalo: 250 };
/** Стените са в реда, в който се изписват размерите. Всичко е в сантиметри. */
export const FORMI = {
  prava: { mebel: 'kuhnya', ime: 'Права', opisanie: 'Права кухня', steni: [{ ime: 'Дължина', min: 150, max: 600, nachalo: 320 }] },
  uglova: {
    mebel: 'kuhnya', ime: 'Ъглова', opisanie: 'Ъглова кухня',
    steni: [{ ime: 'Дълга стена', min: 180, max: 600, nachalo: 320 }, { ime: 'Къса стена', min: 150, max: 450, nachalo: 210 }],
  },
  p: {
    mebel: 'kuhnya', ime: 'П-образна', opisanie: 'П-образна кухня',
    steni: [{ ime: 'Лява стена', min: 150, max: 400, nachalo: 240 }, { ime: 'Средна стена', min: 240, max: 600, nachalo: 300 }, { ime: 'Дясна стена', min: 150, max: 400, nachalo: 200 }],
  },
  ostrov: {
    mebel: 'kuhnya', ime: 'С остров', opisanie: 'Кухня с остров',
    steni: [{ ime: 'Дължина до стената', min: 300, max: 600, nachalo: 360 }, { ime: 'Дължина на острова', min: 120, max: 300, nachalo: 180 }],
  },
  'garderob-prav': { mebel: 'garderob', ime: 'Прав', opisanie: 'Прав гардероб', steni: [{ ime: 'Ширина', min: 80, max: 500, nachalo: 240 }, VISOCHINA] },
  'garderob-nisha': { mebel: 'garderob', ime: 'С ниша', opisanie: 'Гардероб с ниша и пейка', steni: [{ ime: 'Ширина', min: 170, max: 500, nachalo: 280 }, VISOCHINA] },
  'garderob-uglov': {
    mebel: 'garderob', ime: 'Ъглов', opisanie: 'Ъглов гардероб',
    steni: [{ ime: 'Дълга стена', min: 150, max: 400, nachalo: 220 }, { ime: 'Къса стена', min: 120, max: 400, nachalo: 160 }, VISOCHINA],
  },
  'tv-shkaf': { mebel: 'tv', ime: 'Само шкаф', opisanie: 'ТВ шкаф', steni: [{ ime: 'Ширина', min: 120, max: 400, nachalo: 220 }] },
  'tv-raftove': { mebel: 'tv', ime: 'С рафтове', opisanie: 'ТВ секция с рафтове', steni: [{ ime: 'Ширина', min: 180, max: 450, nachalo: 280 }] },
  'tv-letvi': { mebel: 'tv', ime: 'С летви', opisanie: 'ТВ секция с летви и рафтове', steni: [{ ime: 'Ширина', min: 180, max: 450, nachalo: 300 }] },
  'detska-byuro': {
    mebel: 'detska', ime: 'С бюро', opisanie: 'Гардероб и бюро',
    steni: [{ ime: 'Стена с гардероба', min: 150, max: 400, nachalo: 240 }, { ime: 'Стена с бюрото', min: 170, max: 350, nachalo: 240 }],
  },
  'detska-leglo': {
    mebel: 'detska', ime: 'С легло', opisanie: 'Гардероб и легло',
    steni: [{ ime: 'Стена с гардероба', min: 200, max: 400, nachalo: 280 }, { ime: 'Дължина на леглото', min: 160, max: 210, nachalo: 200 }],
  },
  'detska-raftove': { mebel: 'detska', ime: 'Бюро с рафтове', opisanie: 'Бюро с рафтове', steni: [{ ime: 'Дължина', min: 120, max: 350, nachalo: 200 }] },
} as const satisfies Record<string, { mebel: VidMebel; ime: string; opisanie: string; steni: readonly Stena[] }>;
export type Forma = keyof typeof FORMI;
/** Спалните и детските са един вид мебели на една страница. Когато мебелта вече е избрана, се казва точно коя стая е */
export const STAYA: Partial<Record<Forma, string>> = { 'detska-leglo': 'Спалня', 'detska-byuro': 'Детска стая', 'detska-raftove': 'Детска стая' };
/** С коя форма започва чертежът на страницата на всеки вид мебели */
export const PARVA_FORMA: Record<Kategoriya, Forma> = { kuhni: 'uglova', garderobi: 'garderob-prav', spalni: 'detska-leglo', antreta: 'garderob-nisha', 'tv-sektsii': 'tv-raftove' };

/** Една мебел от скицата. В deseni има място за всяка част; null значи „още не знам“. Материалите и dobavki решават цената. */
export interface Skitsa { forma: Forma; razmeri: number[]; deseni: (Desen | null)[]; dobavki: Dobavka[] }
/** Повече мебели на един лист стават твърде дребни, за да се разчетат. */
export const NAY_MNOGO = 3;

export const formsOf = (mebel: VidMebel) => (Object.keys(FORMI) as Forma[]).filter((f) => FORMI[f].mebel === mebel);
export const wallsOf = (forma: Forma): readonly Stena[] => FORMI[forma].steni;
export const zonesOf = (forma: Forma): readonly string[] => MEBELI[FORMI[forma].mebel].zoni;
/** Плот се избира само за кухнята */
export const extrasOf = (mebel: VidMebel) => (Object.keys(DOBAVKI) as Dobavka[]).filter((d) => mebel === 'kuhnya' || !DOBAVKI[d].plot);
export const initialSketch = (forma: Forma): Skitsa => ({ forma, razmeri: wallsOf(forma).map((s) => s.nachalo), deseni: zonesOf(forma).map(() => null), dobavki: [] });

const NE_ZNAM = 'ne-znam';
/** Запис за формуляра, например uglova:320x210:dab-royal,ne-znam,ne-znam:kamak,led. Мебелите са разделени с точка и запетая. */
export const serializeSketch = (mebeli: Skitsa[]) =>
  mebeli.map(({ forma, razmeri, deseni, dobavki }) => [forma, razmeri.join('x'), deseni.map((d) => d ?? NE_ZNAM).join(','), ...(dobavki.length ? [dobavki.join(',')] : [])].join(':')).join(';');

/** Обратното на serializeSketch. Приема само това, което може да се избере на страницата. */
export function parseSketch(zapis: string): Skitsa[] | null {
  const mebeli = zapis.split(';', NAY_MNOGO + 1).map(parseOne);
  return mebeli.length <= NAY_MNOGO && mebeli.every((m) => m !== null) ? mebeli : null;
}
function parseOne(zapis: string): Skitsa | null {
  const [, key, sizes, finishes, extras] = /^([a-z-]+):(\d{2,3}(?:x\d{2,3})*):([a-z0-9,-]+)(?::([a-z,]+))?$/.exec(zapis) ?? [];
  if (!key || !sizes || !finishes || !Object.hasOwn(FORMI, key)) return null;
  const forma = key as Forma;
  const steni = wallsOf(forma);
  const razmeri = sizes.split('x').map(Number);
  if (razmeri.length !== steni.length || razmeri.some((r, i) => r < steni[i]!.min || r > steni[i]!.max)) return null;
  const izbrani = finishes.split(',');
  if (izbrani.length !== zonesOf(forma).length || izbrani.some((d) => d !== NE_ZNAM && !Object.hasOwn(DESENI, d))) return null;
  const dobavki = extras ? (extras.split(',') as Dobavka[]) : [];
  const allowed = extrasOf(FORMI[forma].mebel);
  if (dobavki.some((d, i) => !allowed.includes(d) || dobavki.indexOf(d) !== i) || dobavki.filter((d) => DOBAVKI[d].plot).length > 1) return null;
  return { forma, razmeri, deseni: izbrani.map((d) => (d === NE_ZNAM ? null : (d as Desen))), dobavki };
}

/** „Ъглова кухня, 320 × 210 см“ */
export function describeSize({ forma, razmeri }: Skitsa): string {
  const [a, b, c] = razmeri;
  if (forma === 'ostrov') return `${FORMI[forma].opisanie}, ${a} см, остров ${b} см`;
  if (forma === 'detska-byuro' || forma === 'detska-leglo') return `${FORMI[forma].opisanie}, ${a} и ${b} см`;
  // Височината е последна и се казва отделно, за да не се обърка с дължина на стена
  if (FORMI[forma].mebel === 'garderob') return `${FORMI[forma].opisanie}, ${c ? `${a} × ${b}` : a} см, висок ${c ?? b} см`;
  return `${FORMI[forma].opisanie}, ${razmeri.join(' × ')} см`;
}
/** „долен ред: дъб Роял, ПДЧ; горен ред: AGT крем мат, МДФ“. Неизбраното не се споменава. */
export function describeFinishes({ forma, deseni }: Skitsa): string {
  const izbrani = zonesOf(forma).flatMap((ime, i) => (deseni[i] ? [`${ime[0]!.toLowerCase()}${ime.slice(1)}: ${DESENI[deseni[i]]}${ime === 'Плот' ? '' : `, ${PLOSKOSTI[MATERIAL_OT[deseni[i]]]}`}`] : []));
  return izbrani.join('; ') || 'цветовете още не са избрани';
}
export const describeSketch = (mebel: Skitsa) => [describeSize(mebel), ...mebel.dobavki.map((d) => DOBAVKI[d].opisanie)].join(', ') + ` (${describeFinishes(mebel)})`;
