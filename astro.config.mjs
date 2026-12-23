import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  adapter: vercel(),
});
