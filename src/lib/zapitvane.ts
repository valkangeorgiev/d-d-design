import { parseSketch, type Skitsa } from './skitsa';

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

export const LIMITS = { ime: 80, telefon: 30, imeyl: 254, saobshtenie: 2000, proekt: 120, snimka: 3_000_000 } as const;
/** С по-малко знаци съобщението не казва нищо: „да“, „здравей“ */
export const MIN_MESSAGE = 10;
/** Под толкова време от отварянето на страницата формуляр попълва само робот. */
export const MIN_FILL_MS = 2500;
/** Снимките, които изпращаме, и разширението, с което пристигат. */
const PHOTO_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif',
};

export type Pole = 'ime' | 'telefon' | 'imeyl' | 'nuzhda' | 'saobshtenie' | 'snimka' | 'saglasie' | 'skitsa';
export type Greshki = Partial<Record<Pole, string>>;

export interface Zapitvane {
  ime: string;
  telefon: string;
  imeyl: string;
  /** Празно, когато човекът не е избрал */
  nuzhda: string;
  saobshtenie: string;
  proekt: string;
  /** Скицата от „Начертайте своята кухня“; null, когато няма, и 'greshna', когато записът не е наш */
  skitsa: Skitsa[] | 'greshna' | null;
  saglasie: boolean;
  snimka: File | null;
}

/** Формулярът праща новия ред като два знака. Броим го за един, както го брои полето в браузъра. */
const text = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === 'string' ? value.replace(/\r\n?/g, '\n').trim() : '';
};
/** Номер или адрес, копиран от контактите, носи невидими знаци. */
const visible = (value: string) => value.replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').trim();
/** В копирания номер има и дълги тирета. */
export const cleanPhone = (value: string) => visible(value).replace(/[\u2010-\u2015\u2212]/g, '-').trim();

export function readForm(data: FormData): Zapitvane {
  const file = data.get('snimka');
  const skitsa = text(data, 'skitsa');
  return {
    ime: text(data, 'ime'),
    telefon: cleanPhone(text(data, 'telefon')),
    imeyl: visible(text(data, 'imeyl')),
    nuzhda: text(data, 'nuzhda'),
    saobshtenie: text(data, 'saobshtenie'),
    proekt: text(data, 'proekt').slice(0, LIMITS.proekt),
    skitsa: skitsa ? parseSketch(skitsa) ?? 'greshna' : null,
    saglasie: data.get('saglasie') === 'da',
    snimka: file instanceof File && file.size > 0 ? file : null,
  };
}

/** Български мобилен с липсваща или излишна цифра: на такъв номер няма как да се обадим. Чуждите номера не се пипат. */
function brokenMobile(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  const local = digits.replace(/^(?:00)?3590?(?=8[789]|9[89])/, '0');
  if (local === digits && /^(\+|00)/.test(phone)) return false;
  return /^0?(8[789]|9[89])/.test(local) && !/^0?(8[789]|9[89])\d{7}$/.test(local);
}

/** Казва какво точно не е наред с адреса. Дали пощата съществува, не може да се провери оттук. */
function emailProblem(email: string): string | undefined {
  const example = 'Пример: ivan@abv.bg.';
  if (!email) return 'Напишете имейла си.';
  if (/\p{Script=Cyrillic}/u.test(email)) return `Имейлът се пише на латиница. ${example}`;
  if (/[\s,;]/.test(email)) return `Напишете един имейл, без интервали и запетаи. ${example}`;
  if (!email.includes('@')) return `В имейла липсва знакът @. ${example}`;
  const [name, domain, ...more] = email.split('@');
  if (more.length > 0) return `Знакът @ е повече от веднъж. ${example}`;
  if (!name) return `Липсва частта преди @. ${example}`;
  if (!domain || !domain.includes('.')) return `След @ липсва краят на адреса. ${example}`;
  const nameOk = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/i.test(name);
  const domainOk = /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+([a-z]{2,}|xn--[a-z0-9-]+)$/i.test(domain) && !/\.(con|cmo|ocm)$/i.test(domain);
  if (!nameOk || !domainOk || email.length > LIMITS.imeyl) return `Проверете имейла, има грешка в него. ${example}`;
  return undefined;
}

export function validate(z: Zapitvane): Greshki {
  const errors: Greshki = {};
  if (!z.ime) errors.ime = 'Напишете как да се обръщаме към вас.';
  else if (/@|https?:|www\./i.test(z.ime)) errors.ime = 'Тук напишете само името си.';
  else if ((z.ime.match(/\p{L}/gu) ?? []).length < 2) errors.ime = 'Напишете името си с поне две букви.';
  else if (z.ime.length > LIMITS.ime) errors.ime = 'Името е твърде дълго.';

  const digits = z.telefon.replace(/\D/g, '');
  if (!z.telefon) errors.telefon = 'Напишете телефон, на който да ви се обадим.';
  else if (/\p{L}/u.test(z.telefon)) errors.telefon = 'Телефонът се пише само с цифри. Пример: 088 123 4567.';
  else if (digits.length < 8) errors.telefon = 'Номерът е твърде къс. Пример: 088 123 4567.';
  else if (!/^[+\d(][\d\s()./-]*$/.test(z.telefon) || digits.length > 15 || z.telefon.length > LIMITS.telefon)
    errors.telefon = 'Проверете номера. Трябва да е един и да изглежда така: 088 123 4567.';
  else if (brokenMobile(z.telefon)) errors.telefon = 'Проверете номера, броят на цифрите не излиза. Пример: 088 123 4567.';

  const email = emailProblem(z.imeyl);
  if (email) errors.imeyl = email;

  if (z.nuzhda && !(NUZHDI as readonly string[]).includes(z.nuzhda)) errors.nuzhda = 'Изберете нещо от списъка или го оставете празно.';
  if (!z.saobshtenie) errors.saobshtenie = 'Напишете с няколко думи какви мебели търсите.';
  else if (z.saobshtenie.length < MIN_MESSAGE) errors.saobshtenie = 'Напишете малко повече, например какви мебели търсите и приблизителни размери.';
  else if (z.saobshtenie.length > LIMITS.saobshtenie) errors.saobshtenie = `Съобщението е по-дълго от ${LIMITS.saobshtenie} знака. Съкратете го малко.`;
  // Празен вид значи, че телефонът не го е казал: снимката се проверява при отварянето
  if (z.snimka?.type && !z.snimka.type.startsWith('image/')) errors.snimka = 'Файлът не е снимка. Прикачете JPG или PNG.';
  if (z.skitsa === 'greshna') errors.skitsa = 'Скицата не се разчита. Махнете я или я изпратете отново от чертежа.';
  if (!z.saglasie) errors.saglasie = 'Отбележете съгласието, за да можем да се свържем с вас.';
  return errors;
}

/** Някои телефони не казват вида на файла. Тогава се гледа краят на името. */
export function photoExtension(photo: File): string | undefined {
  if (photo.type) return PHOTO_TYPES[photo.type];
  const end = photo.name.split('.').pop()!.toLowerCase().replace('jpeg', 'jpg');
  return Object.values(PHOTO_TYPES).includes(end) ? end : undefined;
}

/** Проверка на снимката във вида, в който тръгва: браузърът първо я смалява, без JavaScript идва цяла. */
export function photoProblem(photo: File): string | undefined {
  if (!photoExtension(photo)) return 'Тази снимка не може да се отвори. Прикачете JPG или PNG.';
  if (photo.size > LIMITS.snimka) return 'Снимката е твърде голяма. Изберете друга или изпратете без снимка.';
  return undefined;
}

export type Otgovor =
  | { rezultat: 'izprateno' }
  | { rezultat: 'demo' }
  | { rezultat: 'greshki'; greshki: Greshki }
  | { rezultat: 'neuspeh'; saobshtenie: string };
