import type { ImageMetadata } from 'astro';
import { z } from 'astro/zod';
import { parse } from 'yaml';
import materialiRaw from '@/data/materiali.yaml?raw';

const VIDOVE = ['darvo', 'kamak', 'tsvyat'] as const;
export interface Material { id: string; ime: string; kod?: string; vid: (typeof VIDOVE)[number]; src: ImageMetadata }

const red = z.strictObject({
  ime: z.string({ error: 'липсва ime, или името не е в кавички' }),
  kod: z.string({ error: "kod трябва да е в кавички, например kod: '7752'" }).optional(),
  vid: z.enum(VIDOVE, { error: `vid трябва да е едно от: ${VIDOVE.join(', ')}` }),
});
const swatchFiles = import.meta.glob<{ default: ImageMetadata }>('/src/assets/mostri/*.jpg', { eager: true });

const fail = (message: string): never => { throw new Error(`\n\n✗ ${message}\n`); };

const all = new Map(
  Object.entries(parse(materialiRaw) as Record<string, unknown>).map(([id, raw]): [string, Material] => {
    const row = red.safeParse(raw);
    if (!row.success) {
      const why = row.error.issues.map((i) => (i.code === 'unrecognized_keys' ? 'има излишна дума или запетая, сложете името в кавички' : i.message)).join('; ');
      return fail(`Редът „${id}“ в src/data/materiali.yaml е сгрешен: ${why}.`);
    }
    const file = swatchFiles[`/src/assets/mostri/${id}.jpg`];
    if (!file) return fail(`Липсва картинка за материала „${id}“: src/assets/mostri/${id}.jpg`);
    return [id, { id, ...row.data, src: file.default }];
  }),
);

export const materiali: Material[] = [...all.values()];
export const materialById = (id: string): Material => all.get(id) ?? fail(`Няма материал „${id}“ в src/data/materiali.yaml.`);
