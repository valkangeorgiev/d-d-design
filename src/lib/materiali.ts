import type { ImageMetadata } from 'astro';
import { z } from 'astro/zod';
import sharp from 'sharp';
import { parse } from 'yaml';
import materialiRaw from '@/data/materiali.yaml?raw';
import { fail } from './papki';

const VIDOVE = ['darvo', 'kamak', 'tsvyat'] as const;
/** ton: средният цвят на мострата. Стои зад снимката, за да няма празно квадратче, докато тя се зареди. */
export interface Material { id: string; ime: string; kod?: string; vid: (typeof VIDOVE)[number]; src: ImageMetadata; ton: string }

/** Групите, в които материалите се показват навсякъде */
export const GRUPI: { ime: string; vid: Material['vid'] }[] = [
  { ime: 'Дърво', vid: 'darvo' },
  { ime: 'Камък и бетон', vid: 'kamak' },
  { ime: 'Цветове', vid: 'tsvyat' },
];

const red = z.strictObject({
  ime: z.string({ error: 'липсва ime, или името не е в кавички' }),
  kod: z.string({ error: "kod трябва да е в кавички, например kod: '7752'" }).optional(),
  vid: z.enum(VIDOVE, { error: `vid трябва да е едно от: ${VIDOVE.join(', ')}` }),
});
const swatchFiles = import.meta.glob<{ default: ImageMetadata }>('/src/assets/mostri/*.jpg', { eager: true });

async function averageColor(id: string): Promise<string> {
  const { channels } = await sharp(`src/assets/mostri/${id}.jpg`).stats();
  return `rgb(${channels.slice(0, 3).map((c) => Math.round(c.mean)).join(' ')})`;
}

const all = new Map(
  await Promise.all(Object.entries(parse(materialiRaw) as Record<string, unknown>).map(async ([id, raw]): Promise<[string, Material]> => {
    const row = red.safeParse(raw);
    if (!row.success) {
      const why = row.error.issues.map((i) => (i.code === 'unrecognized_keys' ? 'има излишна дума или запетая, сложете името в кавички' : i.message)).join('; ');
      return fail(`Редът „${id}“ в src/data/materiali.yaml е сгрешен: ${why}.`);
    }
    const file = swatchFiles[`/src/assets/mostri/${id}.jpg`];
    if (!file) return fail(`Липсва картинка за материала „${id}“: src/assets/mostri/${id}.jpg`);
    return [id, { id, ...row.data, src: file.default, ton: await averageColor(id) }];
  })),
);

export const materiali: Material[] = [...all.values()];
export const materialById = (id: string): Material => all.get(id) ?? fail(`Няма материал „${id}“ в src/data/materiali.yaml.`);
