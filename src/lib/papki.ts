import { closeSync, openSync, readdirSync, readSync } from 'node:fs';

/** Папките с проекти. Проверяват се преди всичко друго, за да види човекът обяснение, а не техническа грешка. */
export const FOLDER = 'src/content/proekti';

/** Грешките тук ги чете човекът, който добавя проект: казват кой файл и какво да се направи. */
export const fail = (message: string): never => { throw new Error(`\n\n✗ ${message}\n`); };

/** Файловете в папката на проекта, които трябва да са снимки. Без скритите (.DS_Store) и тези на Windows. */
export const photoNames = (slug: string): string[] =>
  readdirSync(`${FOLDER}/${slug}`, { withFileTypes: true })
    .filter((item) => item.isFile() && item.name !== 'proekt.yaml' && !/^\.|^(thumbs\.db|desktop\.ini)$/i.test(item.name))
    .map((item) => item.name);

/** Преименуван HEIC си остава HEIC, затова гледаме началото на файла, а не името. */
function isPhoto(path: string): boolean {
  const start = Buffer.alloc(12);
  const file = openSync(path, 'r');
  readSync(file, start, 0, 12, 0);
  closeSync(file);
  const text = start.toString('latin1');
  return text.startsWith('\xff\xd8') || text.startsWith('\x89PNG') || (text.startsWith('RIFF') && text.endsWith('WEBP'));
}

export function checkFolders(): void {
  for (const { name: slug } of readdirSync(FOLDER, { withFileTypes: true }).filter((item) => item.isDirectory())) {
    const folder = `${FOLDER}/${slug}`;
    // Windows не различава главни букви, а сървърът ги различава, затова сравняваме името точно
    if (!readdirSync(folder).includes('proekt.yaml')) fail(`В папката ${folder} липсва файл с точното име proekt.yaml.`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fail(`Папката „${slug}“ в ${FOLDER} става адрес на страница. Ползвайте само малки латински букви, цифри и тирета.`);
    for (const name of photoNames(slug)) {
      if (!/\.(jpe?g|png|webp)$/i.test(name) || !isPhoto(`${folder}/${name}`)) {
        fail(`${folder}/${name} не може да се покаже. Снимките трябва да са JPG, PNG или WebP. Снимка HEIC от iPhone се отваря и се записва като JPG, само смяна на името не стига.`);
      }
    }
  }
}
