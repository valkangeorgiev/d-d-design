/**
 * Скицата от „Начертайте мебелите си“: какво може да се избере, как се записва и как се описва с думи.
 * Ползва се от чертежа, от формуляра и от сървъра. Самото рисуване е в skitsaChertezh.ts.
 */
export interface Stena { ime: string; min: number; max: number; nachalo: number }

/** Мострите в скицата: редът от src/data/materiali.yaml и името му, както стои в изречение. */
export const DESENI = {
  'dab-royal': 'дъб Роял',
  'kantri-med-7752': 'кънтри мед',
  '6660-dab-delano': 'дъб Делано',
  'membrana-byal-mat': 'мембрана бял мат',
  'agt-krem-mat': 'AGT крем мат',
  'svetlo-sivo-supramat': 'светло сиво мат Supramat',
  '7743d-tamno-siv-beton': 'тъмно сив бетон',
  'svetlo-siv-marbal-glants': 'светло сив марбъл гланц',
} as const;
export type Desen = keyof typeof DESENI;

const FASADI = ['membrana-byal-mat', 'agt-krem-mat', 'svetlo-sivo-supramat', '7743d-tamno-siv-beton', 'dab-royal', 'kantri-med-7752'] as const;
const PLOTOVE = ['dab-royal', 'kantri-med-7752', '6660-dab-delano', '7743d-tamno-siv-beton', 'svetlo-siv-marbal-glants', 'membrana-byal-mat'] as const;

/** Всяка част от мебелта, която се избира с отделен цвят. Редът е редът в записа и в описанието. */
export interface Zona { ime: string; deseni: readonly Desen[] }
interface Mebel { ime: string; nuzhda: string; zoni: readonly Zona[] }
export const MEBELI = {
  kuhnya: { ime: 'Кухня', nuzhda: 'Кухня', zoni: [{ ime: 'Долен ред', deseni: FASADI }, { ime: 'Горен ред', deseni: FASADI }, { ime: 'Плот', deseni: PLOTOVE }] },
  garderob: { ime: 'Гардероб', nuzhda: 'Гардероб', zoni: [{ ime: 'Вратички', deseni: FASADI }, { ime: 'Корпус', deseni: PLOTOVE }] },
  tv: { ime: 'ТВ секция', nuzhda: 'ТВ секция', zoni: [{ ime: 'Вратички', deseni: FASADI }, { ime: 'Плот и детайли', deseni: PLOTOVE }] },
  detska: { ime: 'Детска стая', nuzhda: 'Спалня или детска стая', zoni: [{ ime: 'Вратички', deseni: FASADI }, { ime: 'Плот и детайли', deseni: PLOTOVE }] },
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
    mebel: 'detska', ime: 'С бюро', opisanie: 'Гардероб и бюро за детска стая',
    steni: [{ ime: 'Стена с гардероба', min: 150, max: 400, nachalo: 240 }, { ime: 'Стена с бюрото', min: 170, max: 350, nachalo: 240 }],
  },
  'detska-leglo': {
    mebel: 'detska', ime: 'С легло', opisanie: 'Гардероб и легло за детска стая',
    steni: [{ ime: 'Стена с гардероба', min: 200, max: 400, nachalo: 280 }, { ime: 'Дължина на леглото', min: 160, max: 210, nachalo: 200 }],
  },
  'detska-raftove': { mebel: 'detska', ime: 'Бюро с рафтове', opisanie: 'Бюро с рафтове', steni: [{ ime: 'Дължина', min: 120, max: 350, nachalo: 200 }] },
} as const satisfies Record<string, { mebel: VidMebel; ime: string; opisanie: string; steni: readonly Stena[] }>;
export type Forma = keyof typeof FORMI;

/** Една мебел от скицата. В deseni има място за всяка част; null значи „още не знам“. */
export interface Skitsa { forma: Forma; razmeri: number[]; deseni: (Desen | null)[] }
/** Повече мебели на един лист стават твърде дребни, за да се разчетат. */
export const NAY_MNOGO = 3;

export const formsOf = (mebel: VidMebel) => (Object.keys(FORMI) as Forma[]).filter((f) => FORMI[f].mebel === mebel);
export const wallsOf = (forma: Forma): readonly Stena[] => FORMI[forma].steni;
export const zonesOf = (forma: Forma): readonly Zona[] => MEBELI[FORMI[forma].mebel].zoni;
export const initialSketch = (forma: Forma): Skitsa => ({ forma, razmeri: wallsOf(forma).map((s) => s.nachalo), deseni: zonesOf(forma).map(() => null) });

const NE_ZNAM = 'ne-znam';
/** Запис за формуляра, например uglova:320x210:dab-royal,ne-znam,ne-znam. Мебелите са разделени с точка и запетая. */
export const serializeSketch = (mebeli: Skitsa[]) =>
  mebeli.map(({ forma, razmeri, deseni }) => `${forma}:${razmeri.join('x')}:${deseni.map((d) => d ?? NE_ZNAM).join(',')}`).join(';');

/** Обратното на serializeSketch. Приема само това, което може да се избере на страницата. */
export function parseSketch(zapis: string): Skitsa[] | null {
  const mebeli = zapis.split(';', NAY_MNOGO + 1).map(parseOne);
  return mebeli.length <= NAY_MNOGO && mebeli.every((m) => m !== null) ? mebeli : null;
}
function parseOne(zapis: string): Skitsa | null {
  const [, key, sizes, finishes] = /^([a-z-]+):(\d{2,3}(?:x\d{2,3})*):([a-z0-9,-]+)$/.exec(zapis) ?? [];
  if (!key || !sizes || !finishes || !Object.hasOwn(FORMI, key)) return null;
  const forma = key as Forma;
  const steni = wallsOf(forma);
  const razmeri = sizes.split('x').map(Number);
  if (razmeri.length !== steni.length || razmeri.some((r, i) => r < steni[i]!.min || r > steni[i]!.max)) return null;
  const zoni = zonesOf(forma);
  const izbrani = finishes.split(',');
  if (izbrani.length !== zoni.length || izbrani.some((d, i) => d !== NE_ZNAM && !(zoni[i]!.deseni as readonly string[]).includes(d))) return null;
  return { forma, razmeri, deseni: izbrani.map((d) => (d === NE_ZNAM ? null : (d as Desen))) };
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
/** „долен ред: дъб Роял, плот: тъмно сив бетон“. Неизбраното не се споменава. */
export function describeFinishes({ forma, deseni }: Skitsa): string {
  const izbrani = zonesOf(forma).flatMap(({ ime }, i) => (deseni[i] ? [`${ime[0]!.toLowerCase()}${ime.slice(1)}: ${DESENI[deseni[i]]}`] : []));
  return izbrani.join('; ') || 'цветовете още не са избрани';
}
export const describeSketch = (mebel: Skitsa) => `${describeSize(mebel)} (${describeFinishes(mebel)})`;
