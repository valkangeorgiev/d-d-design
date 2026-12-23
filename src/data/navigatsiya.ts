import { KATEGORII } from './kategorii';

export interface Vrazka { href: string; tekst: string }

const [kuhni, ...drugi] = Object.entries(KATEGORII).map(([id, tekst]): Vrazka => ({ href: `/${id}/`, tekst }));
export const kuhniMenu = kuhni;
/** Останалите мебели, под „За целия дом“ */
export const kategoriiMenu = drugi;
export const glavnoMenu: Vrazka[] = [
  { href: '/proekti/', tekst: 'Проекти' },
  { href: '/kak-rabotim/', tekst: 'Как работим' },
  { href: '/kontakti/', tekst: 'Контакти' },
];
