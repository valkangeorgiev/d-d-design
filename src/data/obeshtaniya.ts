/**
 * Обещанията към клиента. primeren: true значи, че собственикът още не го е потвърдил:
 * в демото стои с етикет „примерно“, а при demo: false изчезва. Потвърдено ли е, сменете на false.
 */
export interface Obeshtanie {
  ime: string;
  tekst: string;
  /** Коя рисунка стои до него (nachalo/ZashtoRisunka.astro) */
  risunka: 'trion' | 'chertezh' | 'kashta' | 'kalendar' | 'metla' | 'mostri';
  primeren: boolean;
}

/** Секцията „Защо точно нас?“ на началната. Показва се, когато има поне две. */
export const obeshtaniya: Obeshtanie[] = [
  {
    ime: 'Изработваме всичко лично',
    tekst: 'Всеки детайл се изработва лично от нас, в нашия цех. Така правим точно това, което искате, по точните размери, които сме уточнили.',
    risunka: 'trion',
    primeren: false,
  },
  {
    ime: 'Цялостна услуга',
    tekst: 'Поемаме всичко: от чертежа до готовата мебел във вашия дом.',
    risunka: 'chertezh',
    primeren: false,
  },
  {
    ime: 'Всички мебели от едно място',
    tekst: 'Изработваме всички мебели за дома и офиса. Не ви трябват различни хора за всяка мебел, ние правим всичко.',
    risunka: 'kashta',
    primeren: false,
  },
  {
    ime: 'Бързо и винаги в срок',
    tekst: 'Изпълняваме поръчката бързо и винаги в срока, който предварително сме уточнили.',
    risunka: 'kalendar',
    primeren: false,
  },
  {
    ime: 'Почистваме всичко след нас',
    tekst: 'Когато монтажът свърши, изнасяме опаковките и изрезките и почистваме праха.',
    risunka: 'metla',
    primeren: false,
  },
  {
    ime: 'Премиум качество',
    tekst: 'Работим с всякакъв тип материали, за всеки бюджет. Какъвто и материал да изберете, качеството винаги е най-доброто.',
    risunka: 'mostri',
    primeren: false,
  },
];

/** Какво влиза в безплатната консултация. Стои до формуляра на всяка страница. */
export const konsultatsiya: { tekst: string; primeren: boolean }[] = [
  { tekst: 'Оглед и замерване у вас', primeren: false },
  { tekst: 'Съвет за подредбата и уредите', primeren: false },
  { tekst: 'Мостри, които виждате на живо', primeren: false },
  { tekst: 'Оферта за точно вашите мебели', primeren: false },
];
