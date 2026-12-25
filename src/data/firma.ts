/**
 * Данните на фирмата. Това е единственото място, където се сменят.
 *
 * primer('…') означава ПРИМЕРНА стойност. Когато получите истинската, махнете „primer(“ и „)“
 * и напишете нея:   telefon: primer('+359 88 000 0000')   →   telefon: '+359 …'
 *
 * demo: true   сайтът е за показване: има примерни данни и отзиви и не се вижда в Google
 * demo: false  истински сайт: примерните данни и отзиви изчезват, Google може да го намира.
 *              Ако телефонът още е примерен или registratsiya е празна, сайтът няма да се публикува.
 */
export interface Primerno {
  readonly primer: string;
}
const primer = (stoynost: string): Primerno => ({ primer: stoynost });

export type Stoynost = string | Primerno;

interface Firma {
  demo: boolean;
  ime: string;
  /** Едно изречение без точка накрая. Стои в долния край на сайта. */
  slogan: string;
  oblast: string;
  /** Показват се с „над“ или „+“. Правят впечатление, затова трябва да са верни. */
  godini: number;
  proekti: number;
  telefon: Stoynost;
  imeyl: Stoynost;
  grad: Stoynost;
  rabotnoVreme: Stoynost;
  /** До колко време се обаждате на оставил запитване. Довършва „Ще ви се обадим …“ */
  obazhdane: Stoynost;
  /** Марките плоскости, с които работите */
  ploskosti: Stoynost[];
  facebook: Stoynost;
  instagram: Stoynost;
  domeyn: Stoynost;
  /** Фирмата, както е в Търговския регистър. Законът иска трите да се виждат в сайта. */
  registratsiya: { ime: string; eik: string; adres: string };
}

export const firma: Firma = {
  demo: true,

  ime: 'D&D Design',
  slogan: 'Интериорни решения за дома и офиса',
  oblast: 'Хасково',
  godini: 25,
  proekti: 350,

  telefon: primer('+359 88 000 0000'),
  imeyl: 'design.d.d25@gmail.com',
  grad: primer('Хасково'),
  rabotnoVreme: primer('Пон–Пет 9:00–18:00'),
  obazhdane: 'до един работен ден',
  // AGT е от вашите карти с цветове. Kronospan е предположение по кодовете (K087, K689…)
  ploskosti: ['AGT', primer('Kronospan')],
  facebook: primer('#'),
  instagram: primer('#'),

  // Адресът на сайта, когато има домейн, например 'https://ddesign.bg'
  domeyn: primer('https://d-d-design.vercel.app'),

  // Например ime: '„Име“ ЕООД', eik: '123456789', adres: 'гр. Хасково, ул. … № …'
  registratsiya: { ime: '', eik: '', adres: '' },
};
