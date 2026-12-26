import { EVENTS } from '@/lib/sabitiya';
import { photoProblem, readForm, validate, type Greshki, type Otgovor, type Pole } from '@/lib/zapitvane';
import { track } from './otchitane';

/** Времето включва и качването, а снимка по слаба мрежа върви бавно. */
const TIMEOUT_MS = { plain: 20_000, photo: 60_000 };

/** Снимките от телефон са по няколко мегабайта. Смаляваме ги, преди да тръгнат. */
async function shrink(file: File): Promise<File> {
  if (file.size < 900_000 && /^image\/(jpeg|png)$/.test(file.type)) return file;
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null);
  // Браузърът не я отваря (например HEIC в Chrome): тръгва както е, ако може
  if (!bitmap) return file;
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
  // Надписът е в отделен елемент, защото в бутона е и рисуваният контур
  const caption = submit.querySelector('span')!;
  const label = caption.textContent!;
  const phone = form.dataset.telefon!;
  const removePhoto = find<HTMLButtonElement>('[data-mahni-snimka]');
  const control = (name: Pole) => form.elements.namedItem(name) as HTMLInputElement;
  let busy = false;
  let checked = false;
  /** Полетата, на които вече се показва грешка: тези, които човекът е попълвал и напуснал */
  const visited = new Set<Pole>();
  /** Проблем със снимката, който се вижда чак при изпращане. Стои на екрана до следващия опит или друга снимка. */
  let photoError = '';

  // Проверяваме сами, за да са съобщенията на български и до самото поле
  form.noValidate = true;

  // Без съгласие не се изпраща: бутонът чака отметката. Без скрипт браузърът я иска сам (required), а сървърът проверява винаги
  const syncConsent = () => {
    const agreed = control('saglasie').checked;
    submit.disabled = !agreed;
    find('[data-chaka-saglasie]').hidden = agreed;
    form.querySelector<HTMLElement>('.kakvo')!.hidden = !agreed;
  };
  syncConsent();
  control('saglasie').addEventListener('change', syncConsent);
  // При връщане назад браузърът възстановява отметката, без да съобщи
  addEventListener('pageshow', syncConsent);

  const show = (all: Greshki) => {
    const errors = checked ? all : (Object.fromEntries(Object.entries(all).filter(([name]) => visited.has(name as Pole))) as Greshki);
    form.querySelectorAll<HTMLElement>('[data-greshka]').forEach((slot) => {
      const name = slot.dataset.greshka as Pole;
      slot.textContent = errors[name] ?? '';
      if (errors[name]) control(name).setAttribute('aria-invalid', 'true');
      else control(name).removeAttribute('aria-invalid');
    });
  };
  const focusFirst = (errors: Greshki) => {
    const first = [...form.querySelectorAll<HTMLElement>('[data-greshka]')].find((slot) => errors[slot.dataset.greshka as Pole]);
    if (!first) return;
    const field = control(first.dataset.greshka as Pole);
    // Скицата е в скрито поле, което не приема фокус: отива се при нея самата
    (field.type === 'hidden' ? field.closest<HTMLElement>('[tabindex]') : field)?.focus();
  };
  const setBusy = (value: boolean) => {
    busy = value;
    submit.setAttribute('aria-disabled', String(value));
    caption.textContent = value ? 'Изпращаме…' : label;
    control('snimka').disabled = value;
    removePhoto.disabled = value;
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

  const check = (data: FormData): Greshki => ({ ...validate(readForm(data)), ...(photoError && { snimka: photoError }) });
  const refresh = () => show(check(new FormData(form)));
  const showFile = () => {
    photoError = '';
    const file = control('snimka').files?.[0];
    find('[data-fayl-ime]').textContent = file?.name ?? '';
    removePhoto.hidden = !file;
    if (file) visited.add('snimka');
    refresh();
  };
  control('snimka').addEventListener('change', showFile);
  removePhoto.addEventListener('click', () => {
    control('snimka').value = '';
    showFile();
    control('snimka').focus();
  });

  form.addEventListener('input', refresh);

  // Грешката излиза, щом човекът попълни полето и продължи нататък. Не докато пише и не за поле, което само е подминал.
  // Чака пръста или мишката да се вдигнат: съобщението избутва полетата надолу и натискането би отишло на друго място
  let pressing = false;
  addEventListener('pointerdown', () => { pressing = true; }, true);
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { pressing = false; }, true);
  const settle = () => { if (pressing) setTimeout(settle, 80); else refresh(); };
  form.addEventListener('focusout', (event) => {
    const field = event.target as HTMLInputElement;
    if (!form.querySelector(`[data-greshka="${field.name}"]`) || field.type === 'file' || field.type === 'checkbox' || !field.value.trim() || visited.has(field.name as Pole)) return;
    visited.add(field.name as Pole);
    setTimeout(settle, 120);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    checked = true;
    status.textContent = '';
    photoError = '';
    const data = new FormData(form);
    const errors = check(data);
    show(errors);
    if (Object.keys(errors).length > 0) return focusFirst(errors);

    setBusy(true);
    const abort = new AbortController();
    let timer = 0;
    try {
      const { snimka } = readForm(data);
      if (snimka) {
        const small = await shrink(snimka).catch(() => snimka);
        photoError = photoProblem(small) ?? '';
        if (photoError) {
          setBusy(false); // изключено поле не приема фокус
          show({ snimka: photoError });
          return focusFirst({ snimka: photoError });
        }
        data.set('snimka', small, small.name);
      }
      data.set('vreme', String(Math.round(performance.now())));
      timer = window.setTimeout(() => abort.abort(), snimka ? TIMEOUT_MS.photo : TIMEOUT_MS.plain);
      const response = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' }, signal: abort.signal });
      const answer = (await response.json()) as Otgovor;
      setBusy(false);
      if (answer.rezultat === 'greshki') { show(answer.greshki); focusFirst(answer.greshki); }
      else if (answer.rezultat === 'neuspeh') status.textContent = answer.saobshtenie;
      else finish(answer.rezultat === 'demo');
    } catch {
      status.textContent = navigator.onLine
        ? `Запитването не тръгна. Написаното е запазено: опитайте пак или ни се обадете на ${phone}.`
        : `Няма връзка с интернет. Написаното е запазено: опитайте пак, когато се свържете, или ни се обадете на ${phone}.`;
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  });

  find('[data-novo]').addEventListener('click', () => {
    form.reset();
    syncConsent();
    checked = false;
    visited.clear();
    showFile();
    done.hidden = true;
    form.hidden = false;
    control('ime').focus();
  });
  const removeProject = section.querySelector<HTMLButtonElement>('[data-mahni-proekt]');
  if (removeProject) removeProject.hidden = false;
  removeProject?.addEventListener('click', () => {
    section.querySelector('[data-haresan]')?.remove();
    control('ime').focus();
  });
}

document.querySelectorAll<HTMLFormElement>('[data-zapitvane]').forEach(setup);
