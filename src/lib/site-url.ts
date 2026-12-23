import { firma } from '../data/firma';

/** Адресът на сайта за canonical, sitemap и споделяне: изричен, после този от Vercel, после от firma.ts. */
export function siteUrl(): string {
  const explicit = process.env.SITE_URL;
  if (explicit) return explicit;
  if (typeof firma.domeyn === 'string') return firma.domeyn;
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercelHost ? `https://${vercelHost}` : firma.domeyn.primer;
}
