import './scripts/lib/windows-cp-fix';
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import { siteUrl } from './src/lib/site-url';

// На компютъра ключовете са в .env; във Vercel идват от настройките на проекта
try { process.loadEnvFile(); } catch { /* няма .env */ }

export default defineConfig({
  site: siteUrl(),
  output: 'static',
  trailingSlash: 'always',
  // Контактите са в края на „За нас“. Старият адрес още може да е записан някъде
  redirects: { '/kontakti/': '/za-nas/#zapitvane' },
  adapter: vercel(),
  // 4321 (по подразбиране) се ползва от друг проект на същия компютър
  server: { port: 4410 },
  // Стиловете са малко: вътре в страницата тя се показва с една заявка по-рано
  build: { inlineStylesheets: 'always' },
});
