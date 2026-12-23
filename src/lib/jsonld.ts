import { site } from './site';

export interface Troha { ime: string; href: string }

/** Данни за фирмата към търсачките. Влизат само потвърдени стойности: без примерен телефон, адрес и отзиви. */
export function businessJsonLd(base: URL) {
  const { phone, email, city, socials } = site.confirmed;
  return {
    '@type': 'HomeAndConstructionBusiness',
    '@id': new URL('/#firma', base).href,
    name: site.name,
    description: 'Кухни, гардероби и мебели по поръчка: 3D проект, изработка в собствен цех, доставка и монтаж.',
    url: base.href,
    logo: new URL('/logo.svg', base).href,
    image: new URL('/og.jpg', base).href,
    address: { '@type': 'PostalAddress', addressCountry: 'BG', addressRegion: site.region, ...(city && { addressLocality: city }) },
    areaServed: [
      { '@type': 'AdministrativeArea', name: 'Хасковска област' },
      { '@type': 'Country', name: 'България' },
    ],
    ...(phone && { telephone: phone }),
    ...(email && { email }),
    ...(socials.length > 0 && { sameAs: socials }),
  };
}

export function breadcrumbJsonLd(trohi: Troha[], base: URL) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [{ ime: 'Начало', href: '/' }, ...trohi].map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: t.ime,
      item: new URL(t.href, base).href,
    })),
  };
}
