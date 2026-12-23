import { firma } from '../data/firma';

/** Адресът на сайта за canonical, sitemap и споделяне: от firma.ts, после SITE_URL, после този от Vercel. */
export function siteUrl(): string {
  const { domeyn } = firma;
  const own = typeof domeyn === 'string' ? domeyn.trim() : '';
  const address = own || process.env.SITE_URL?.trim() || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!address && !firma.demo) console.warn('\n! Няма адрес на сайта: попълнете domeyn в src/data/firma.ts. Засега се ползва примерният.\n');
  const full = address || (typeof domeyn === 'string' ? 'https://d-d-design.vercel.app' : domeyn.primer);
  const url = URL.parse(/^[a-z]+:/i.test(full) ? full : `https://${full}`);
  if (!url || !/^https?:$/.test(url.protocol) || !/^[^.]+(\.[^.]+)+$|^localhost$/.test(url.hostname)) {
    throw new Error(`\n\n✗ Адресът на сайта „${full}“ не е валиден. Напишете го така: domeyn: 'https://ddesign.bg'\n`);
  }
  return url.origin;
}
