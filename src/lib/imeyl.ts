import { describeSketch } from './skitsa';
import { photoExtension, type Zapitvane } from './zapitvane';

interface Nastroyki { klyuch: string; ot: string; do: string[] }

/** Праща запитването през Resend (https://resend.com). Хвърля грешка, ако писмото не е прието. */
export async function sendInquiry(z: Zapitvane, { klyuch, ot, do: to }: Nastroyki): Promise<void> {
  const lines = [
    `Име: ${z.ime}`,
    `Телефон: ${z.telefon}`,
    `Нужда: ${z.nuzhda}`,
    z.proekt && `Харесан проект: ${z.proekt}`,
    z.skitsa && z.skitsa !== 'greshna' && z.skitsa.map((m, i, all) => `Скица${all.length > 1 ? ` ${i + 1}` : ''}: ${describeSketch(m)}`).join('\n'),
    z.saobshtenie && `\n${z.saobshtenie}`,
  ].filter(Boolean);
  const attachments = z.snimka
    ? [{ filename: `snimka.${photoExtension(z.snimka)}`, content: Buffer.from(await z.snimka.arrayBuffer()).toString('base64') }]
    : undefined;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${klyuch}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: ot,
      to,
      subject: `Запитване от сайта: ${z.nuzhda}, ${z.ime}`.replace(/[\r\n]+/g, ' '),
      text: lines.join('\n'),
      attachments,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Resend отговори ${response.status}: ${(await response.text()).slice(0, 300)}`);
}
