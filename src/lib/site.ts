import { cleanPhone } from './zapitvane';
import { firma, type Primerno, type Stoynost } from '../data/firma';
import { PRIMERNI } from '../data/tseni';

const isSample = (v: Stoynost): v is Primerno => typeof v !== 'string';

/** Само потвърдена стойност. За данните към Google, където примерно не бива да влиза. Празно значи „няма“. */
const confirmed = (v: Stoynost): string | null => (isSample(v) ? null : v.trim() || null);
/** Примерните стойности се виждат само в демото. В истинския сайт липсват, вместо да подвеждат. */
const visible = (v: Stoynost): string | null => (isSample(v) ? (firma.demo ? v.primer : null) : confirmed(v));

const phone = cleanPhone(isSample(firma.telefon) ? firma.telefon.primer : firma.telefon);
// За набиране: +359 (0)88… и 00359 88… стават +359 88…
const dial = phone.replace(/\(0\)/g, '').replace(/[^+\d]/g, '').replace(/^00/, '+');
// Хваща и случая, в който думата primer е махната, но номерът още е примерният или е този от обяснението
const samplePhone = isSample(firma.telefon) || /88(0000000|1234567)$/.test(dial);

const stop = (why: string, fix = "сложете истинския телефон:  telefon: '+359 88 123 4567',"): never => {
  throw new Error(`\n\n✗ Сайтът не може да се публикува: ${why}\n  Отворете src/data/firma.ts и ${fix}\n`);
};
if (!firma.demo && samplePhone) stop('demo е false, а телефонът още е примерният.');
if (!/^[+\d(][\d\s()./-]*$/.test(phone) || !/^\+?\d{8,13}$/.test(dial)) stop(`телефонът „${phone}“ не е един цял номер.`);

const { ime, eik, adres } = firma.registratsiya;
const legal = ime && eik && adres ? { ime, eik, adres } : null;
if (!firma.demo && !legal) stop('липсват данните на фирмата от Търговския регистър.', 'попълнете ime, eik и adres в registratsiya.');

const city = visible(firma.grad);
const hours = visible(firma.rabotnoVreme);

export const site = {
  demo: firma.demo,
  name: firma.ime,
  slogan: firma.slogan,
  region: firma.oblast,
  years: firma.godini,
  projects: firma.proekti,
  /** Име, ЕИК и адрес от регистъра, или null, докато не са попълнени */
  legal,
  phone,
  phoneHref: `tel:${dial}`,
  email: visible(firma.imeyl),
  hours,
  /** Празно, докато срокът за обаждане не е потвърден */
  callback: visible(firma.obazhdane),
  brands: firma.ploskosti.map((v) => ({ name: visible(v), sample: isSample(v) })).filter((b) => b.name !== null),
  /** Цените в „Начертайте своите мебели“: примерните са само за демото */
  tseni: { pokazani: firma.demo || !PRIMERNI, primerni: PRIMERNI },
  /** Град и работно време на един ред */
  kadeIKoga: [city, hours].filter(Boolean).join(', '),
  facebook: visible(firma.facebook),
  instagram: visible(firma.instagram),
  confirmed: {
    phone: samplePhone ? null : phone,
    email: confirmed(firma.imeyl),
    city: confirmed(firma.grad),
    socials: [confirmed(firma.facebook), confirmed(firma.instagram)].filter((s) => s !== null),
  },
} as const;
