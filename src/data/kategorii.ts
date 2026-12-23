/** Видовете мебели. Ключът се пише в proekt.yaml и е адресът на страницата. */
export const KATEGORII = {
  kuhni: 'Кухни',
  garderobi: 'Гардероби',
  spalni: 'Спални и детски',
  antreta: 'Антрета',
  'tv-sektsii': 'ТВ секции',
} as const;

export type Kategoriya = keyof typeof KATEGORII;
