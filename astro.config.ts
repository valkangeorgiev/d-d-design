import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import { siteUrl } from './src/lib/site-url';

export default defineConfig({
  site: siteUrl(),
  output: 'static',
  trailingSlash: 'always',
  adapter: vercel(),
});
