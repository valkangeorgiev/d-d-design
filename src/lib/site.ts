import { firma, type Primerno } from '../data/firma';

type Stoynost = string | Primerno;
const isSample = (v: Stoynost): v is Primerno => typeof v !== 'string';

/** Само потвърдена стойност. За данните към Google, където примерно не бива да влиза. */
const confirmed = (v: Stoynost): string | null => (isSample(v) ? null : v);
/** Примерните стойности се виждат само в демото. В истинския сайт липсват, вместо да подвеждат. */
const visible = (v: Stoynost): string | null => (isSample(v) ? (firma.demo ? v.primer : null) : v);

if (!firma.demo && isSample(firma.telefon)) {
  throw new Error(
    '\n\n✗ Сайтът не може да се публикува: demo е false, а телефонът още е примерният.\n' +
      "  Отворете src/data/firma.ts и сложете истинския телефон:  telefon: '+359 …',\n",
  );
}

const phone = isSample(firma.telefon) ? firma.telefon.primer : firma.telefon;
export const telHref = (nomer: string) => `tel:${nomer.replace(/[^+\d]/g, '')}`;

export const site = {
  demo: firma.demo,
  name: firma.ime,
  slogan: firma.slogan,
  phone,
  phoneHref: telHref(phone),
  email: visible(firma.imeyl),
  city: visible(firma.grad),
  hours: visible(firma.rabotnoVreme),
  facebook: visible(firma.facebook),
  instagram: visible(firma.instagram),
  confirmed: {
    phone: confirmed(firma.telefon),
    email: confirmed(firma.imeyl),
    city: confirmed(firma.grad),
    socials: [confirmed(firma.facebook), confirmed(firma.instagram)].filter((s) => s !== null),
  },
} as const;
