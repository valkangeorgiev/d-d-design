/**
 * Цените в „Начертайте своите мебели“, в евро от–до, с изработка и монтаж, без уреди и мивка.
 *
 * ПРИМЕРНИ СА: ориентир по публикувани цени в България, проверени на 25.12.2026, а не ценоразпис на фирмата.
 * Докато PRIMERNI е true, цените се виждат само при demo: true. Когато собственикът даде свои числа,
 * сменете ги тук и сложете false. Източници:
 * - кухни: kolkoevro.com (400–600 / 600–900 / 900–1200 €/м), optimastroy.com (305–510 / 510–920 / 920–1530 €/м без монтаж),
 *   daibau.bg (ПДЧ 350–700, лакиран МДФ 550–1100 €/м), mebelisofia.bg (от 1000 €/м), mebelipro.eu (ПДЧ от 700 €/м)
 * - плотове, осветление, гардероби на м², ТВ шкафове и бюра: таблиците на velaro.bg за 2026 г.; гардероби и daibau.bg (300–1000 €/м)
 * - ТВ секции с рафтове: готовите модели на bogora.com (464–1872 €)
 * - разликата между цвят, десен и МДФ: ламинирано ПДЧ в praktiker.bg (бяло 12,27, черно 12,78, венге 15,33, дъб 16,99 €/м²)
 *   и home-max.bg (15,99 €/м²); AGT МДФ в balkanyug.bg и platin.bg (80–115 € за лист 3,4 м²), мембрана 64–98 €/м²
 * - без пряк източник, наша преценка: летвите, рафтовете над бюро, леглото, плавното затваряне на линеен метър
 */
import type { Desen } from '@/lib/skitsa';

export const PRIMERNI = true;

export type OtDo = readonly [ot: number, do_: number];

/** От какво е материалът. Това решава цената му: дъб и мрамор върху ПДЧ са печатан десен и струват еднакво. */
export const PLOSKOSTI = { tsvyat: 'ПДЧ', desen: 'ПДЧ', mdf: 'МДФ', boya: 'боядисан МДФ' } as const;
export type Ploskost = keyof typeof PLOSKOSTI;

/**
 * Кой материал от какво е. ПРЕДПОЛОЖЕНИЕ по имената и кодовете: AGT, Supramat, гланцът и мембраната са МДФ,
 * RAL е боядисване, останалите са ПДЧ. Да се потвърди от собственика.
 */
export const MATERIAL_OT: Record<Desen, Ploskost> = {
  'maslo-oreh': 'desen',
  'kantri-med-7752': 'desen',
  'k087-dark-rockford-hickory': 'desen',
  'k689-natural-canella': 'desen',
  '6692-alpiyski-kesten': 'desen',
  '6660-dab-delano': 'desen',
  '7785-dab-taros': 'desen',
  'dab-royal': 'desen',
  'rosi-6650': 'desen',
  '6681-mramor-kalkuta': 'desen',
  'svetlo-siv-marbal-glants': 'desen',
  'k367-cream-navona': 'desen',
  '7743d-tamno-siv-beton': 'desen',
  'k217-white-andromeda': 'desen',
  'rosi-3029a': 'tsvyat',
  'k097-dusk-blue': 'tsvyat',
  'agt-3015a': 'mdf',
  'tsvyat-po-ral': 'boya',
  '9014-krem': 'tsvyat',
  'agt-krem-mat': 'mdf',
  'k7045-hg-satin': 'mdf',
  'byal-mat': 'tsvyat',
  'byal-glants': 'mdf',
  'membrana-byal-mat': 'mdf',
  '7760-edelvais': 'tsvyat',
  '399-studio-sivo': 'tsvyat',
  'svetlo-sivo-supramat': 'mdf',
  'granitno-sivo-supramat': 'mdf',
  'agt-6022': 'mdf',
};

/** plot: избира се един от плотовете; останалите се добавят поотделно */
export const DOBAVKI = {
  kompakt: { ime: 'Компактен', plot: true, opisanie: 'компактен плот' },
  kamak: { ime: 'Камък', plot: true, opisanie: 'плот от технически камък' },
  plavno: { ime: 'Плавно затваряне', plot: false, opisanie: 'плавно затваряне' },
  led: { ime: 'LED осветление', plot: false, opisanie: 'LED осветление' },
} as const;
export type Dobavka = keyof typeof DOBAVKI;

type Red = { tsvyat: OtDo } & Partial<Record<Exclude<Ploskost, 'tsvyat'> | Dobavka, OtDo>>;
/**
 * tsvyat е цялата мебел от едноцветно ПДЧ, най-ниската цена. mdf и boya са цялата мебел с такива вратички,
 * а desen, плотовете, механизмите и светлината са добавка към нея. desen е за една част (долен ред, корпус…).
 * Кухни, ТВ секции, бюра и рафтове са на линеен метър, гардеробите на квадратен метър лице, леглото е за брой.
 */
export const TSENI = {
  kuhnya: { tsvyat: [430, 620], mdf: [600, 850], boya: [820, 1150], desen: [5, 10], kompakt: [80, 130], kamak: [200, 320], plavno: [40, 70], led: [25, 55] },
  garderob: { tsvyat: [130, 190], mdf: [180, 260], boya: [260, 370], desen: [4, 8], plavno: [8, 15], led: [10, 25] },
  tvShkaf: { tsvyat: [100, 160], mdf: [150, 230], boya: [240, 350], desen: [5, 10], plavno: [15, 30], led: [30, 60] },
  tvRaftove: { tsvyat: [170, 260], mdf: [240, 360], boya: [360, 520], desen: [6, 12], plavno: [15, 30], led: [30, 60] },
  tvLetvi: { tsvyat: [220, 330], mdf: [300, 440], boya: [430, 620], desen: [8, 15], plavno: [15, 30], led: [30, 60] },
  byuro: { tsvyat: [140, 180], mdf: [210, 290], boya: [330, 460], desen: [5, 10], plavno: [15, 30], led: [20, 40] },
  // Рафтовете нямат вратички
  raftove: { tsvyat: [50, 80], desen: [3, 6] },
  leglo: { tsvyat: [300, 450], mdf: [450, 650], boya: [650, 950], desen: [15, 30], plavno: [25, 45] },
} as const satisfies Record<string, Red>;
export type RedTsena = keyof typeof TSENI;
