import type { APIRoute } from 'astro';
import { sendInquiry } from '@/lib/imeyl';
import { site } from '@/lib/site';
import { MIN_FILL_MS, photoProblem, readForm, validate, type Otgovor } from '@/lib/zapitvane';

export const prerender = false;

const env = (name: string) => process.env[name]?.trim() || undefined;

/** Прост праг срещу поредица от едно място. Пази в паметта на текущата функция. */
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 6;
const recent = new Map<string, number[]>();
/** Запазва място за запитването, или връща null, когато са твърде много. Неуспешните не се броят. */
function reserve(ip: string): { release: () => void } | null {
  const now = Date.now();
  for (const [key, times] of recent) if (now - times[times.length - 1] > WINDOW_MS) recent.delete(key);
  const times = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (times.length >= MAX_PER_WINDOW) return null;
  recent.set(ip, [...times, now]);
  return {
    release: () => {
      const left = [...(recent.get(ip) ?? [])];
      const at = left.indexOf(now);
      if (at >= 0) left.splice(at, 1);
      if (left.length > 0) recent.set(ip, left);
      else recent.delete(ip);
    },
  };
}

const callUs = `Обадете ни се на ${site.phone}.`;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const wantsJson = request.headers.get('accept')?.includes('application/json') ?? false;
  const reply = (status: number, body: Otgovor) =>
    wantsJson ? Response.json(body, { status }) : new Response(page(body), { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });

  let data: FormData;
  try {
    data = await request.formData();
  } catch {
    return reply(400, { rezultat: 'neuspeh', saobshtenie: `Запитването не стигна цяло. Опитайте пак без снимка. ${callUs}` });
  }

  // Капан за роботи: полето е скрито, човек не го вижда, а страницата не се попълва за секунда
  const elapsed = Number(data.get('vreme'));
  if (data.get('uebsayt') || (elapsed > 0 && elapsed < MIN_FILL_MS)) {
    return reply(400, { rezultat: 'neuspeh', saobshtenie: `Не успяхме да приемем запитването. Опитайте още веднъж след малко. ${callUs}` });
  }

  const inquiry = readForm(data);
  const errors = validate(inquiry);
  const photoError = inquiry.snimka && !errors.snimka && photoProblem(inquiry.snimka);
  if (photoError) errors.snimka = photoError;
  if (Object.keys(errors).length > 0) return reply(422, { rezultat: 'greshki', greshki: errors });

  const key = env('RESEND_API_KEY');
  const addresses = (list: string | null | undefined) => (list ?? '').split(/[,;]/).map((address) => address.trim()).filter(Boolean);
  const own = addresses(env('ZAPITVANE_DO'));
  const to = own.length > 0 ? own : addresses(site.email);
  if (!key && site.demo) return reply(200, { rezultat: 'demo' });
  if (!key || to.length === 0) {
    console.error(`Запитванията от сайта не се изпращат: липсва ${key ? 'ZAPITVANE_DO или imeyl в src/data/firma.ts' : 'RESEND_API_KEY'}.`);
    return reply(503, { rezultat: 'neuspeh', saobshtenie: `В момента не можем да приемем запитването оттук. ${callUs}` });
  }

  const place = reserve(clientAddress);
  if (!place) return reply(429, { rezultat: 'neuspeh', saobshtenie: `Вече получихме няколко запитвания от вас. ${callUs}` });
  try {
    await sendInquiry(inquiry, { klyuch: key, ot: env('ZAPITVANE_OT') ?? `${site.name} <onboarding@resend.dev>`, do: to });
  } catch (error) {
    place.release();
    console.error('Запитването не е изпратено:', error);
    return reply(502, { rezultat: 'neuspeh', saobshtenie: `Запитването не тръгна. ${callUs}` });
  }
  return reply(200, { rezultat: 'izprateno' });
};

/** Отговор за браузър без JavaScript. */
function page(body: Otgovor): string {
  const [title, text] =
    body.rezultat === 'izprateno' ? ['Получихме запитването', 'Ще ви се обадим на посочения телефон в работно време.']
    : body.rezultat === 'demo' ? ['Демо версия', 'Запитването не е изпратено.']
    : body.rezultat === 'greshki' ? ['Нещо липсва', Object.values(body.greshki).join(' ')]
    : ['Запитването не е изпратено', body.saobshtenie];
  return `<!doctype html><html lang="bg"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${title}</title><body style="margin:0;padding:12vh 6vw;background:#f6f0e6;color:#3b332c;font:1.125rem/1.6 system-ui,sans-serif"><h1>${title}</h1><p>${text}</p><p><a href="/kontakti/#zapitvane" style="color:inherit">Обратно към формуляра</a></p></body></html>`;
}
