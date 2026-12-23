import { readFileSync } from 'node:fs';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { parse } from 'yaml';
import { KATEGORII, type Kategoriya } from './data/kategorii';
import { klipove } from './data/klipove';

const mostri = Object.keys(parse(readFileSync('src/data/materiali.yaml', 'utf8')));
const kategorii = Object.keys(KATEGORII) as [Kategoriya, ...Kategoriya[]];

const kategoriya = z.enum(kategorii, { error: `Непознат вид мебели. Може да е: ${kategorii.join(', ')}` });
const tekst = (pole: string) => z.string({ error: `Липсва ${pole}, или текстът не е в кавички` });

const proekti = defineCollection({
  loader: glob({
    base: './src/content/proekti',
    pattern: '*/proekt.yaml',
    // Името на папката е адресът на проекта
    generateId: ({ entry }) => entry.split('/')[0],
  }),
  schema: z.strictObject({
    ime: tekst('ime'),
    kategorii: z.array(kategoriya, { error: 'kategorii се пише в квадратни скоби, например [kuhni]' }).min(1, { error: 'Изберете поне един вид в kategorii' }),
    opisanie: tekst('opisanie'),
    tekst: tekst('tekst'),
    izbran: z.number({ error: 'izbran е число, например izbran: 1' }).int().positive({ error: 'izbran започва от 1' }).optional(),
    korici: z.partialRecord(kategoriya, z.number().int().positive()).default({}),
    materiali: z
      .array(z.strictObject({
        mostra: z.string().refine((id) => mostri.includes(id), { error: 'Няма такъв материал в src/data/materiali.yaml' }),
        kade: z.string().optional(),
      }))
      .default([]),
    snimki: z.array(z.string()).default([]),
    klipove: z.array(z.string().refine((id) => Object.hasOwn(klipove, id), { error: 'Няма такъв клип в src/data/klipove.ts' })).default([]),
  }),
});

export const collections = { proekti };
