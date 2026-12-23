import type { APIRoute } from 'astro';
import { site as firma } from '@/lib/site';

/** В демото обхождането е разрешено нарочно: така Google вижда noindex в самите страници. */
export const GET: APIRoute = ({ site }) =>
  new Response(['User-agent: *', 'Allow: /', 'Disallow: /api/', ...(firma.demo ? [] : ['', `Sitemap: ${new URL('/sitemap.xml', site).href}`]), ''].join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
