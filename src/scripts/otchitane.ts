type Data = Record<string, string>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    va?: (kind: 'event', payload: { name: string; data?: Data }) => void;
  }
}

/**
 * Едно място за отчитане. Сайтът не зарежда проследяващи скриптове: събитията отиват в dataLayer
 * (Google Tag Manager) и във Vercel Analytics, ако някое от двете бъде включено.
 */
export function track(name: string, data?: Data): void {
  (window.dataLayer ??= []).push({ event: name, ...data });
  window.va?.('event', { name, data });
}
