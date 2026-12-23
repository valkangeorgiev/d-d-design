import { firma } from '../data/firma';

/** Адресът на сайта за canonical, sitemap и споделяне: от firma.ts, после SITE_URL, после този от Vercel. */
export function siteUrl(): string {
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const own = typeof firma.domeyn === 'string' ? firma.domeyn : process.env.SITE_URL;
  const address = own?.trim() || vercelHost;
  if (!address && !firma.demo) console.warn('\n! Няма адрес на сайта: попълнете domeyn в src/data/firma.ts. Засега се ползва примерният.\n');
  const full = address || (firma.domeyn as { primer: string }).primer;
  const url = URL.parse(/^https?:\/\//.test(full) ? full : `https://${full}`);
  if (!url) throw new Error(`\n\n✗ Адресът на сайта „${full}“ не е валиден. Напишете го така: domeyn: 'https://ddesign.bg'\n`);
  return url.origin;
}
