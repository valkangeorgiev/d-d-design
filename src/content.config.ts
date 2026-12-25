import { readFileSync } from 'node:fs';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { parse } from 'yaml';
import { KATEGORII, type Kategoriya } from './data/kategorii';
import { klipove } from './data/klipove';
import { SKITSI, type Skitsa } from './lib/chertezhi';
import { checkFolders } from './lib/papki';
import { FORMI, type Forma } from './lib/skitsa';

checkFolders();

const mostri = Object.keys(parse(readFileSync('src/data/materiali.yaml', 'utf8')));
const kategorii = Object.keys(KATEGORII) as [Kategoriya, ...Kategoriya[]];

const skitsi = Object.keys(SKITSI) as [Skitsa, ...Skitsa[]];
const formi = Object.keys(FORMI) as [Forma, ...Forma[]];

const kategoriya = z.enum(kategorii, { error: `Непознат вид мебели. Може да е: ${kategorii.join(', ')}` });
const tekst = (pole: string) => z.string({ error: `Липсва ${pole}, или текстът не е в кавички` }).trim().min(1, { error: `${pole} е празно` });
/** Дума без нищо след нея (snimki:) е същото като липсваща. */
const spisak = <T extends z.ZodType>(red: T, pole: string) =>
  z.array(red, { error: `Под ${pole} всеки ред започва с тире` }).nullish().transform((v) => v ?? []);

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
    korici: z.partialRecord(kategoriya, z.number({ error: 'korici иска номер на снимка, например { spalni: 3 }' }).int().positive(), { error: 'korici се пише така: { spalni: 3 }' }).nullish().transform((v) => v ?? {}),
    skitsa: z.enum(skitsi, { error: `Непозната скица. Може да е: ${skitsi.join(', ')}` }).optional(),
    forma: z.enum(formi, { error: `Непозната forma. Може да е: ${formi.join(', ')}` }).optional(),
    materiali: spisak(z.strictObject({
      mostra: tekst('mostra').refine((id) => mostri.includes(id), { error: 'Няма такъв материал в src/data/materiali.yaml' }),
      kade: tekst('kade').optional(),
    }, { error: 'Материал се пише така: - { mostra: byal-mat, kade: "вратички" }' }), 'materiali'),
    snimki: spisak(tekst('описание на снимка'), 'snimki'),
    klipove: spisak(z.string().refine((id) => Object.hasOwn(klipove, id), { error: 'Няма такъв клип в src/data/klipove.ts' }), 'klipove'),
  }),
});

export const collections = { proekti };
