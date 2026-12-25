import { KATEGORII } from './kategorii';

export interface Vrazka { href: string; tekst: string }

/**
 * Менюто горе, след „Мебели“ с падащия списък (mebeliMenu). Тема, която има своя страница, отваря нея,
 * а „Вашата скица“ води до избора на мебел на началната, оттам към чертежа на нейната страница. Контактите са в края на „За нас“.
 * `stranitsa` е страницата със същата тема: докато човек е на нея, точката в менюто е подчертана.
 */
export const glavnoMenu: (Vrazka & { stranitsa?: string })[] = [
  { href: '/proekti/', tekst: 'Проекти', stranitsa: '/proekti/' },
  { href: '/#nachertayte', tekst: 'Вашата скица' },
  { href: '/kak-rabotim/', tekst: 'Как работим', stranitsa: '/kak-rabotim/' },
  { href: '/za-nas/', tekst: 'За нас', stranitsa: '/za-nas/' },
];

/** Страниците по вид мебел: в падащото меню и в долния край на сайта */
export const mebeliMenu = Object.entries(KATEGORII).map(([id, tekst]): Vrazka => ({ href: `/${id}/`, tekst }));
/** Останалите страници, в долния край на сайта */
export const stranitsiMenu: Vrazka[] = [
  { href: '/proekti/', tekst: 'Проекти' },
  { href: '/kak-rabotim/', tekst: 'Как работим' },
  { href: '/za-nas/', tekst: 'За нас' },
  { href: '/poveritelnost/', tekst: 'Поверителност' },
  { href: '/biskvitki/', tekst: 'Бисквитки' },
];
