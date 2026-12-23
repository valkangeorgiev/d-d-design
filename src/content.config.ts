import { readFileSync } from 'node:fs';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { parse } from 'yaml';
import { KATEGORII, type Kategoriya } from './data/kategorii';
import { klipove } from './data/klipove';

const mostri = Object.keys(parse(readFileSync('src/data/materiali.yaml', 'utf8')));
const kategorii = Object.keys(KATEGORII) as [Kategoriya, ...Kategoriya[]];

const proekti = defineCollection({
  loader: glob({
    base: './src/content/proekti',
    pattern: '*/proekt.yaml',
    // Името на папката е адресът на проекта
    generateId: ({ entry }) => entry.split('/')[0],
  }),
  schema: z.strictObject({
    ime: z.string(),
    kategorii: z.array(z.enum(kategorii)).min(1),
    opisanie: z.string(),
    tekst: z.string(),
    izbran: z.number().optional(),
    korici: z.partialRecord(z.enum(kategorii), z.number().int().positive()).default({}),
    materiali: z
      .array(z.strictObject({
        mostra: z.string().refine((id) => mostri.includes(id), { error: 'Няма такъв материал в src/data/materiali.yaml' }),
        kade: z.string().optional(),
      }))
      .default([]),
    snimki: z.array(z.string()).default([]),
    klipove: z.array(z.string().refine((id) => id in klipove, { error: 'Няма такъв клип в src/data/klipove.ts' })).default([]),
  }),
});

export const collections = { proekti };
