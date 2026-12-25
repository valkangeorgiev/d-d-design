import type { APIRoute } from 'astro';
import { KATEGORII } from '@/data/kategorii';
import { proekti } from '@/lib/proekti';

export const GET: APIRoute = ({ site }) => {
  const paths = [
    '/',
    ...Object.keys(KATEGORII).map((k) => `/${k}/`),
    '/proekti/',
    ...proekti.map((p) => p.href),
    '/kak-rabotim/',
    '/kontakti/',
    '/poveritelnost/',
    '/biskvitki/',
  ];
  const urls = paths.map((path) => `<url><loc>${new URL(path, site).href}</loc></url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
