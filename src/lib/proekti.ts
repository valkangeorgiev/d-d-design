import type { ImageMetadata } from 'astro';
import { getCollection } from 'astro:content';
import type { Kategoriya } from '@/data/kategorii';
import { skitsaZa, type Skitsa } from './chertezhi';
import { materialById, type Material } from './materiali';
import { fail, FOLDER, photoNames } from './papki';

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
  /** Чертежът в началото на страницата */
  skitsa: Skitsa;
}

const photoFiles = import.meta.glob<{ default: ImageMetadata }>('/src/content/proekti/*/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP,Jpg,Png}', { eager: true });
const byNumber = new Intl.Collator('en', { numeric: true });

function photos(slug: string, ime: string, alts: string[]): Snimka[] {
  const folder = `${FOLDER}/${slug}`;
  const names = photoNames(slug).sort(byNumber.compare);
  if (names.length === 0) fail(`В папката ${folder} няма нито една снимка.`);
  if (alts.length > 0 && alts.length !== names.length) fail(`${folder}: снимките са ${names.length}, а описанията под snimki са ${alts.length}. Трябва да са поравно и в същия ред.`);
  return names.map((name, i) => {
    const file = photoFiles[`/${folder}/${name}`] ?? fail(`${folder}/${name}: напишете името с малки букви: ${name.toLowerCase()}.`);
    return { src: file.default, alt: alts[i] ?? `${ime}, снимка ${i + 1}` };
  });
}

const entries = await getCollection('proekti');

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
    skitsa: data.skitsa ?? skitsaZa[data.kategorii[0]!],
  };
}).sort((a, b) => (a.izbran ?? 99) - (b.izbran ?? 99) || a.ime.localeCompare(b.ime, 'bg'));

export const inCategory = (kategoriya: Kategoriya) => proekti.filter((p) => p.kategorii.includes(kategoriya));

/** Проект, който страница показва по име. `where` е файлът, в който името е записано. */
export function projectBySlug(slug: string, where: string): Proekt {
  return proekti.find((p) => p.slug === slug) ?? fail(`Няма проект „${slug}“, а ${where} го показва. Сменете името там или върнете папката.`);
}
/** Точно определена снимка от проект, броено от 1. */
export function photoOf(slug: string, number: number, where: string): Snimka {
  return projectBySlug(slug, where).snimki[number - 1] ?? fail(`${where} показва снимка ${number} от проекта „${slug}“, а такава няма.`);
}
export const cover = (p: Proekt, kategoriya?: Kategoriya): Snimka => p.snimki[((kategoriya && p.korici[kategoriya]) ?? 1) - 1];
