import { closeSync, openSync, readdirSync, readSync } from 'node:fs';
import type { ImageMetadata } from 'astro';
import { getCollection } from 'astro:content';
import type { Kategoriya } from '@/data/kategorii';
import { materialById, type Material } from './materiali';

export interface Snimka { src: ImageMetadata; alt: string }

export interface Proekt {
  slug: string;
  href: string;
  ime: string;
  kategorii: Kategoriya[];
  opisanie: string;
  tekst: string;
  izbran?: number;
  materiali: (Material & { kade?: string })[];
  snimki: Snimka[];
  /** Снимката, с която проектът се показва на страницата на дадена категория */
  korici: Partial<Record<Kategoriya, number>>;
  klipove: string[];
}

const FOLDER = 'src/content/proekti';
const PHOTO = /\.(jpe?g|png|webp)$/i;
const photoFiles = import.meta.glob<{ default: ImageMetadata }>('/src/content/proekti/*/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP,Jpg,Png}', { eager: true });
const byNumber = new Intl.Collator('en', { numeric: true });

/** Преименуван HEIC си остава HEIC, затова гледаме началото на файла, а не името. */
function isPhoto(path: string): boolean {
  const start = Buffer.alloc(12);
  const file = openSync(path, 'r');
  readSync(file, start, 0, 12, 0);
  closeSync(file);
  const text = start.toString('latin1');
  return text.startsWith('\xff\xd8') || text.startsWith('\x89PNG') || (text.startsWith('RIFF') && text.endsWith('WEBP'));
}

/** Грешките тук ги чете човекът, който добавя проект: казват кой файл и какво да се направи. */
const fail = (message: string): never => { throw new Error(`\n\n✗ ${message}\n`); };

function photos(slug: string, ime: string, alts: string[]): Snimka[] {
  const folder = `${FOLDER}/${slug}`;
  // Скритите файлове (.DS_Store) и тези на Windows (Thumbs.db) не са на човека
  const files = readdirSync(folder, { withFileTypes: true }).filter((item) => item.isFile()).map((item) => item.name).filter((name) => name !== 'proekt.yaml' && !/^\.|^(thumbs\.db|desktop\.ini)$/i.test(name));
  const other = files.find((name) => !PHOTO.test(name) || !isPhoto(`${folder}/${name}`));
  if (other) fail(`${folder}/${other} не може да се покаже. Снимките трябва да са JPG, PNG или WebP. Снимка HEIC от iPhone се отваря и се записва като JPG, само смяна на името не стига.`);
  const names = files.sort(byNumber.compare);
  if (names.length === 0) fail(`В папката ${folder} няма нито една снимка.`);
  if (alts.length > 0 && alts.length !== names.length) fail(`${folder}: снимките са ${names.length}, а описанията под snimki са ${alts.length}. Трябва да са поравно и в същия ред.`);
  return names.map((name, i) => {
    const file = photoFiles[`/${folder}/${name}`] ?? fail(`${folder}/${name}: напишете името с малки букви: ${name.toLowerCase()}.`);
    return { src: file.default, alt: alts[i] ?? `${ime}, снимка ${i + 1}` };
  });
}

const entries = await getCollection('proekti');
for (const { name } of readdirSync(FOLDER, { withFileTypes: true }).filter((item) => item.isDirectory())) {
  // Windows не различава главни букви, а сървърът ги различава, затова сравняваме името точно
  if (!readdirSync(`${FOLDER}/${name}`).includes('proekt.yaml')) fail(`В папката ${FOLDER}/${name} липсва файл с точното име proekt.yaml.`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) fail(`Папката „${name}“ в ${FOLDER} става адрес на страница. Ползвайте само малки латински букви, цифри и тирета.`);
}

export const proekti: Proekt[] = entries.map(({ id, data }) => {
  const snimki = photos(id, data.ime, data.snimki);
  for (const [kategoriya, broy] of Object.entries(data.korici)) {
    if (broy > snimki.length) fail(`${FOLDER}/${id}/proekt.yaml: korici сочи снимка ${broy} за ${kategoriya}, а снимките са ${snimki.length}.`);
  }
  return {
    ...data,
    slug: id,
    href: `/proekti/${id}/`,
    materiali: data.materiali.map(({ mostra, kade }) => ({ ...materialById(mostra), kade })),
    snimki,
  };
}).sort((a, b) => (a.izbran ?? 99) - (b.izbran ?? 99) || a.ime.localeCompare(b.ime, 'bg'));

export const inCategory = (kategoriya: Kategoriya) => proekti.filter((p) => p.kategorii.includes(kategoriya));
export const izbraniKuhni = inCategory('kuhni').filter((p) => p.izbran !== undefined);

/** Проект, който страница показва по име. `where` е файлът, в който името е записано. */
export function projectBySlug(slug: string, where: string): Proekt {
  return proekti.find((p) => p.slug === slug) ?? fail(`Няма проект „${slug}“, а ${where} го показва. Сменете името там или върнете папката.`);
}
/** Точно определена снимка от проект, броено от 1. */
export function photoOf(slug: string, number: number, where: string): Snimka {
  return projectBySlug(slug, where).snimki[number - 1] ?? fail(`${where} показва снимка ${number} от проекта „${slug}“, а такава няма.`);
}
export const cover = (p: Proekt, kategoriya?: Kategoriya): Snimka => p.snimki[((kategoriya && p.korici[kategoriya]) ?? 1) - 1];
