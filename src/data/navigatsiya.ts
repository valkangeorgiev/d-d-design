import { KATEGORII } from './kategorii';

export interface Vrazka { href: string; tekst: string }

/**
 * Менюто горе следва секциите на началната страница, в същия ред. „Проекти“ и „Контакти“ отварят цяла страница.
 * `stranitsa` е страницата със същата тема: докато човек е на нея, точката в менюто е подчертана.
 */
export const glavnoMenu: (Vrazka & { stranitsa?: string })[] = [
  { href: '/proekti/', tekst: 'Проекти', stranitsa: '/proekti/' },
  { href: '/#nachertayte', tekst: 'Вашата скица' },
  { href: '/#kak-rabotim', tekst: 'Как работим', stranitsa: '/kak-rabotim/' },
  { href: '/#otzivi-zaglavie', tekst: 'Отзиви' },
  { href: '/#vaprosi', tekst: 'Въпроси' },
  { href: '/kontakti/', tekst: 'Контакти', stranitsa: '/kontakti/' },
];

/** Долният край на сайта води към самите страници */
export const mebeliMenu = Object.entries(KATEGORII).map(([id, tekst]): Vrazka => ({ href: `/${id}/`, tekst }));
export const stranitsiMenu: Vrazka[] = [
  { href: '/proekti/', tekst: 'Проекти' },
  { href: '/kak-rabotim/', tekst: 'Как работим' },
  { href: '/kontakti/', tekst: 'Контакти' },
  { href: '/poveritelnost/', tekst: 'Поверителност' },
  { href: '/biskvitki/', tekst: 'Бисквитки' },
];
