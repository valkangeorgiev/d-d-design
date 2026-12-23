import { EVENTS } from '@/lib/analytics-events';
import { LIMITS, readForm, validate, type Greshki, type Otgovor, type Pole } from '@/lib/zapitvane';
import { track } from './track';

const TIMEOUT_MS = 20_000;
const opened = performance.now();

/** Снимките от телефон са по няколко мегабайта. Смаляваме ги, преди да тръгнат. */
async function shrink(file: File): Promise<File> {
  if (file.size < 900_000 && /^image\/(jpeg|png)$/.test(file.type)) return file;
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.82));
  if (!blob) throw new Error('Снимката не може да се смали');
  return new File([blob], 'snimka.jpg', { type: 'image/jpeg' });
}

function setup(form: HTMLFormElement): void {
  const section = form.closest<HTMLElement>('[data-forma]')!;
  const find = <T extends HTMLElement>(selector: string) => section.querySelector<T>(selector)!;
  const submit = find<HTMLButtonElement>('[data-izprati]');
  const status = find('[data-sastoyanie]');
  const done = find('[data-uspeh]');
  const label = submit.textContent!;
  const control = (name: Pole) => form.elements.namedItem(name) as HTMLInputElement;
  let busy = false;
  let checked = false;

  // Проверяваме сами, за да са съобщенията на български и до самото поле
  form.noValidate = true;

  const show = (errors: Greshki) => {
    form.querySelectorAll<HTMLElement>('[data-greshka]').forEach((slot) => {
      const name = slot.dataset.greshka as Pole;
      slot.textContent = errors[name] ?? '';
      if (errors[name]) control(name).setAttribute('aria-invalid', 'true');
      else control(name).removeAttribute('aria-invalid');
    });
  };
  const focusFirst = (errors: Greshki) => {
    const first = [...form.querySelectorAll<HTMLElement>('[data-greshka]')].find((slot) => errors[slot.dataset.greshka as Pole]);
    if (first) control(first.dataset.greshka as Pole).focus();
  };
  const setBusy = (value: boolean) => {
    busy = value;
    submit.setAttribute('aria-disabled', String(value));
    submit.textContent = value ? 'Изпращаме…' : label;
  };
  const finish = (demo: boolean) => {
    find('[data-uspeh-zaglavie]').textContent = demo ? 'Демо версия: запитването не е изпратено' : 'Получихме запитването ви';
    find('[data-uspeh-tekst]').textContent = demo
      ? 'Всичко е попълнено правилно. В истинския сайт запитването ще отиде по имейл до D&D Design.'
      : 'Ще ви се обадим в работно време на телефона, който оставихте. Ако бързате, обадете се вие:';
    form.hidden = true;
    done.hidden = false;
    done.focus({ preventScroll: true });
    done.scrollIntoView({ block: 'center' });
    track(demo ? EVENTS.formDemo : EVENTS.formSent, { stranitsa: location.pathname, nuzhda: control('nuzhda').value });
  };

  const showFile = () => { find('[data-fayl-ime]').textContent = control('snimka').files?.[0]?.name ?? ''; };
  control('snimka').addEventListener('change', showFile);

  form.addEventListener('input', () => { if (checked) show(validate(readForm(new FormData(form)))); });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    checked = true;
    status.textContent = '';
    const data = new FormData(form);
    const errors = validate(readForm(data));
    show(errors);
    if (Object.keys(errors).length > 0) return focusFirst(errors);

    setBusy(true);
    try {
      const { snimka } = readForm(data);
      if (snimka) {
        const small = await shrink(snimka).catch(() => null);
        if (!small || small.size > LIMITS.snimka) {
          const problem = { snimka: 'Не успяхме да отворим тази снимка. Изберете друга или изпратете без нея.' };
          show(problem);
          return focusFirst(problem);
        }
        data.set('snimka', small, small.name);
      }
      data.set('vreme', String(Math.round(performance.now() - opened)));
      const response = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT_MS) });
      const answer = (await response.json()) as Otgovor;
      if (answer.rezultat === 'greshki') { show(answer.greshki); focusFirst(answer.greshki); }
      else if (answer.rezultat === 'neuspeh') status.textContent = answer.saobshtenie;
      else finish(answer.rezultat === 'demo');
    } catch {
      status.textContent = navigator.onLine
        ? 'Запитването не тръгна. Написаното е запазено: опитайте пак или ни се обадете.'
        : 'Няма връзка с интернет. Написаното е запазено: опитайте пак, когато се свържете.';
    } finally {
      setBusy(false);
    }
  });

  find('[data-novo]').addEventListener('click', () => {
    form.reset();
    showFile();
    checked = false;
    show({});
    done.hidden = true;
    form.hidden = false;
    control('ime').focus();
  });
  section.querySelector('[data-mahni-proekt]')?.addEventListener('click', () => {
    section.querySelector('[data-haresan]')?.remove();
    control('ime').focus();
  });
}

document.querySelectorAll<HTMLFormElement>('[data-zapitvane]').forEach(setup);
