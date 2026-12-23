import type { ImageMetadata } from 'astro';
import { getCollection } from 'astro:content';
import materialiRaw from '@/data/materiali.yaml?raw';
import type { Kategoriya } from '@/data/kategorii';
import { parse } from 'yaml';

export interface Snimka { src: ImageMetadata; alt: string }
export interface Material { id: string; ime: string; kod?: string; vid: 'darvo' | 'kamak' | 'tsvyat'; src: ImageMetadata; kade?: string }

const photoFiles = import.meta.glob<{ default: ImageMetadata }>('/src/content/proekti/*/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG}', { eager: true });
const swatchFiles = import.meta.glob<{ default: ImageMetadata }>('/src/assets/mostri/*.jpg', { eager: true });

const materialData = parse(materialiRaw) as Record<string, Pick<Material, 'ime' | 'kod' | 'vid'>>;

function material(id: string): Material {
  const file = swatchFiles[`/src/assets/mostri/${id}.jpg`];
  if (!file) throw new Error(`\n\n✗ Липсва картинка за материала „${id}“: src/assets/mostri/${id}.jpg\n`);
  return { id, ...materialData[id], src: file.default };
}
export const materiali: Material[] = Object.keys(materialData).map(material);

export interface Proekt {
  slug: string;
  href: string;
  ime: string;
  kategorii: Kategoriya[];
  opisanie: string;
  tekst: string;
  izbran?: number;
  materiali: Material[];
  snimki: Snimka[];
  /** Снимката, с която проектът се показва на страницата на дадена категория */
  korici: Partial<Record<Kategoriya, number>>;
  klipove: string[];
}

export const proekti: Proekt[] = (await getCollection('proekti')).map(({ id, data }) => {
  const paths = Object.keys(photoFiles).filter((path) => path.startsWith(`/src/content/proekti/${id}/`)).sort();
  if (paths.length === 0) throw new Error(`\n\n✗ В папката src/content/proekti/${id} няма нито една снимка.\n`);
  return {
    ...data,
    slug: id,
    href: `/proekti/${id}/`,
    materiali: data.materiali.map(({ mostra, kade }) => ({ ...material(mostra), kade })),
    snimki: paths.map((path, i) => ({ src: photoFiles[path].default, alt: data.snimki[i] ?? `${data.ime}, снимка ${i + 1}` })),
  };
}).sort((a, b) => (a.izbran ?? 99) - (b.izbran ?? 99) || a.ime.localeCompare(b.ime, 'bg'));

export const izbrani = proekti.filter((p) => p.izbran);
export const otKategoriya = (kategoriya: Kategoriya) => proekti.filter((p) => p.kategorii.includes(kategoriya));
export const proektPo = (slug: string): Proekt => {
  const hit = proekti.find((p) => p.slug === slug);
  if (!hit) throw new Error(`Няма проект „${slug}“`);
  return hit;
};
export const korica = (p: Proekt, kategoriya?: Kategoriya): Snimka => p.snimki[((kategoriya && p.korici[kategoriya]) ?? 1) - 1] ?? p.snimki[0];
