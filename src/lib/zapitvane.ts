/** Правилата на формуляра. Едни и същи в браузъра и на сървъра. */
export const NUZHDI = [
  'Кухня',
  'Гардероб',
  'Спалня или детска стая',
  'Антре',
  'ТВ секция',
  'Мебели за целия дом',
  'Мебели за офис',
  'Друго',
] as const;

export const LIMITS = { ime: 80, telefon: 30, saobshtenie: 2000, proekt: 120, snimka: 3_000_000 } as const;
/** Под толкова време от отварянето на страницата формуляр попълва само робот. */
export const MIN_FILL_MS = 2500;

export type Pole = 'ime' | 'telefon' | 'nuzhda' | 'saobshtenie' | 'snimka' | 'saglasie';
export type Greshki = Partial<Record<Pole, string>>;

export interface Zapitvane {
  ime: string;
  telefon: string;
  nuzhda: string;
  saobshtenie: string;
  proekt: string;
  saglasie: boolean;
  snimka: File | null;
}

const text = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === 'string' ? value.trim() : '';
};

export function readForm(data: FormData): Zapitvane {
  const file = data.get('snimka');
  return {
    ime: text(data, 'ime'),
    telefon: text(data, 'telefon'),
    nuzhda: text(data, 'nuzhda'),
    saobshtenie: text(data, 'saobshtenie'),
    proekt: text(data, 'proekt').slice(0, LIMITS.proekt),
    saglasie: data.get('saglasie') === 'da',
    snimka: file instanceof File && file.size > 0 ? file : null,
  };
}

export function validate(z: Zapitvane): Greshki {
  const errors: Greshki = {};
  if (!z.ime) errors.ime = 'Напишете как да се обръщаме към вас.';
  else if (z.ime.length > LIMITS.ime) errors.ime = 'Името е твърде дълго.';

  const digits = z.telefon.replace(/\D/g, '');
  if (!z.telefon) errors.telefon = 'Напишете телефон, на който да ви се обадим.';
  else if (!/^[+\d][\d\s()./-]*$/.test(z.telefon) || digits.length < 8 || digits.length > 15 || z.telefon.length > LIMITS.telefon)
    errors.telefon = 'Проверете номера. Трябва да изглежда така: 088 123 4567.';

  if (!(NUZHDI as readonly string[]).includes(z.nuzhda)) errors.nuzhda = 'Изберете какво ви трябва.';
  if (z.saobshtenie.length > LIMITS.saobshtenie) errors.saobshtenie = `Съобщението е по-дълго от ${LIMITS.saobshtenie} знака. Съкратете го малко.`;
  if (z.snimka && !z.snimka.type.startsWith('image/')) errors.snimka = 'Файлът не е снимка. Прикачете JPG или PNG.';
  if (!z.saglasie) errors.saglasie = 'Отбележете съгласието, за да можем да ви се обадим.';
  return errors;
}

export type Otgovor =
  | { rezultat: 'izprateno' }
  | { rezultat: 'demo' }
  | { rezultat: 'greshki'; greshki: Greshki }
  | { rezultat: 'neuspeh'; saobshtenie: string };
