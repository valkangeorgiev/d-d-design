/** „Начертайте мебелите си“: изборът отдясно променя чертежа, а бутонът го слага във формуляра. */
import { DESENI, describeSize, describeSketch, FORMI, formsOf, initialSketch, MEBELI, NAY_MNOGO, parseSketch, serializeSketch, wallsOf, type Desen, type Forma, type Skitsa, type VidMebel } from '@/lib/skitsa';
import { drawSketch } from '@/lib/skitsaChertezh';

const SVG = 'http://www.w3.org/2000/svg';
const FADE_MS = 240;
const STORE = 'skitsa';

interface Mebel extends Skitsa { id: string }

function setup(section: HTMLElement): void {
  const find = <T extends Element>(selector: string) => section.querySelector<T>(selector)!;
  const sheet = find<SVGSVGElement>('[data-list]');
  const layer = find<SVGGElement>('[data-parcheta]');
  const caption = find<HTMLElement>('[data-opis]');
  const list = find<HTMLElement>('[data-spisak]');
  const addButton = find<HTMLButtonElement>('[data-dobavi]');

  let nextId = 0;
  const withId = (skitsa: Skitsa): Mebel => ({ ...skitsa, id: `mebel-${nextId++}` });
  /** Скицата се пази до затварянето на раздела, за да не се губи при презареждане. */
  function restore(): Skitsa[] | null {
    try { return parseSketch(sessionStorage.getItem(STORE) ?? ''); } catch { return null; }
  }
  const items: Mebel[] = (restore() ?? [initialSketch('uglova')]).map(withId);
  let active = items[0]!;
  const typeOf = (m: Skitsa): VidMebel => FORMI[m.forma].mebel;
  /** Имената в списъка: „Гардероб“, а при втори „Гардероб 2“ */
  const nameOf = (m: Mebel) => {
    const same = items.filter((other) => typeOf(other) === typeOf(m));
    return MEBELI[typeOf(m)].ime + (same.length > 1 ? ` ${same.indexOf(m) + 1}` : '');
  };

  /** Стената е една стойност, показана на две места: плъзгач и число. */
  const walls = new Map<Forma, { slider: HTMLInputElement; number: HTMLInputElement }[]>();
  for (const group of section.querySelectorAll<HTMLElement>('[data-steni]')) {
    walls.set(group.dataset.steni as Forma, [...group.querySelectorAll('[data-stena]')].map((row) => ({
      slider: row.querySelector<HTMLInputElement>('[data-plazgach]')!,
      number: row.querySelector<HTMLInputElement>('[data-chislo]')!,
    })));
  }

  const reveal = (g: SVGGElement, order: number) => { g.classList.add('nov'); g.style.setProperty('--red', `${order * 28}ms`); };
  /** Подрежда децата на layer или на мебел: редът е важен, защото по-предното закрива задното. */
  const place = (parent: Element, child: Element, before: Element | null) => {
    const next: ChildNode | null = before ? before.nextSibling : parent.firstChild;
    if (next !== child) parent.insertBefore(child, next);
  };
  const keyed = (parent: Element, attr: string) => new Map([...parent.querySelectorAll<SVGGElement>(`:scope > [${attr}]:not(.maha)`)].map((g) => [g.getAttribute(attr)!, g]));
  const fadeOut = (g: Element) => { g.classList.add('maha'); setTimeout(() => g.remove(), FADE_MS); };

  /** Сменя само парчетата, които са различни: новите се изчертават, излишните избледняват. */
  function draw() {
    const { viewBox, shirina, grupi } = drawSketch(items);
    sheet.setAttribute('viewBox', viewBox);
    sheet.style.setProperty('--ed', `${(shirina / 100).toFixed(3)}px`);
    const oldGroups = keyed(layer, 'data-g');
    let added = 0;
    let lastGroup: Element | null = null;
    for (const { koya, x, y, parcheta } of grupi) {
      const item = typeof koya === 'number' ? items[koya]! : null;
      const id = item ? item.id : String(koya);
      let group = oldGroups.get(id);
      if (group) oldGroups.delete(id);
      else {
        group = document.createElementNS(SVG, 'g');
        group.dataset.g = id;
        if (item) group.dataset.mebel = '';
      }
      group.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      group.toggleAttribute('data-aktivna', item === active);
      if (item) paint(item, group);
      place(layer, group, lastGroup);
      lastGroup = group;

      const old = keyed(group, 'data-k');
      let before: Element | null = null;
      for (const { klyuch, svg } of parcheta) {
        let g = old.get(klyuch);
        if (g) {
          old.delete(klyuch);
          // Познатото парче се мести веднага. Иначе при плъзгане всичко би се рисувало отначало на всяка стъпка
          g.classList.remove('nov');
        } else {
          g = document.createElementNS(SVG, 'g');
          g.dataset.k = klyuch;
          reveal(g, added++);
        }
        if (g.dataset.svg !== svg) {
          // Чертежът е изцяло от нашия код: в него влизат само числа
          g.innerHTML = svg;
          g.dataset.svg = svg;
        }
        place(group, g, before);
        before = g;
      }
      old.forEach(fadeOut);
    }
    oldGroups.forEach(fadeOut);
  }

  const swatch = (mebel: VidMebel, zone: number, desen: Desen | null) => section.querySelector<HTMLInputElement>(`[name="skitsa-tsvyat-${mebel}-${zone}"][value="${desen ?? ''}"]`)!;
  function paint(item: Mebel, group: SVGGElement) {
    item.deseni.forEach((desen, zone) => {
      const { ton, sharkaZa } = swatch(typeOf(item), zone, desen).dataset;
      // Шарката се тегли чак когато някой я избере
      if (sharkaZa) for (const image of sheet.querySelectorAll<SVGImageElement>(`[id^="desen-${sharkaZa}-"] image:not([href])`)) image.setAttribute('href', image.dataset.sharka!);
      for (const side of ['x', 'y', 'z']) {
        const name = `--z${zone}${side}`;
        if (ton) group.style.setProperty(name, sharkaZa ? `url(#desen-${sharkaZa}-${side})` : ton);
        else group.style.removeProperty(name);
      }
    });
  }

  /** Полетата отдясно показват избраната мебел. */
  function showControls() {
    const mebel = typeOf(active);
    for (const part of section.querySelectorAll<HTMLElement>('[data-za]')) part.hidden = part.dataset.za !== mebel;
    for (const group of section.querySelectorAll<HTMLElement>('[data-steni]')) group.hidden = group.dataset.steni !== active.forma;
    find<HTMLInputElement>(`[name="skitsa-mebel"][value="${mebel}"]`).checked = true;
    find<HTMLInputElement>(`[name="skitsa-forma-${mebel}"][value="${active.forma}"]`).checked = true;
    walls.get(active.forma)!.forEach(({ slider, number }, i) => {
      const value = String(active.razmeri[i]);
      // Полето, в което се пише в момента, не се пипа
      if (number !== document.activeElement) number.value = value;
      if (slider !== document.activeElement) slider.value = value;
    });
    active.deseni.forEach((desen, zone) => {
      const input = swatch(mebel, zone, desen);
      input.checked = true;
      input.closest('[data-zona]')!.querySelector('[data-izbran]')!.textContent = desen ? DESENI[desen] : 'още не знам';
    });
  }
  function showList() {
    const rows = find<HTMLUListElement>('[data-mebeli]');
    list.hidden = items.length < 2;
    addButton.hidden = items.length >= NAY_MNOGO;
    const template = find<HTMLTemplateElement>('[data-red]');
    rows.replaceChildren(...items.map((item) => {
      const row = template.content.cloneNode(true) as DocumentFragment;
      const pick = row.querySelector<HTMLButtonElement>('[data-izberi]')!;
      const remove = row.querySelector<HTMLButtonElement>('[data-mahni]')!;
      pick.textContent = nameOf(item);
      pick.setAttribute('aria-pressed', String(item === active));
      pick.addEventListener('click', () => { select(item); rows.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus(); });
      remove.setAttribute('aria-label', `Махнете от скицата: ${nameOf(item)}`);
      remove.addEventListener('click', () => {
        items.splice(items.indexOf(item), 1);
        select(item === active ? items[0]! : active);
        // Натиснатият бутон вече го няма, затова фокусът отива на останалата мебел или на „Добавете“
        (rows.querySelector<HTMLElement>('[aria-pressed="true"]:not([hidden] *)') ?? addButton).focus();
      });
      return row;
    }));
  }

  const form = document.querySelector<HTMLFormElement>('[data-zapitvane]');
  const slot = form?.querySelector<HTMLElement>('[data-skitsa-vav-forma]');
  const field = form?.elements.namedItem('skitsa') as HTMLInputElement | null | undefined;
  const attached = () => !!slot && !slot.hidden;
  const describeAll = () => items.map(describeSketch).join('\n');
  /** Скицата във формуляра следва листа, докато не бъде махната */
  function attach() {
    if (!slot || !field) return;
    field.value = serializeSketch(items);
    field.disabled = false;
    slot.querySelector('[data-skitsa-opis]')!.textContent = items.map(describeSize).join('\n');
    const small = slot.querySelector<SVGSVGElement>('[data-malka]')!;
    small.setAttribute('viewBox', sheet.getAttribute('viewBox')!);
    small.style.cssText = sheet.style.cssText;
    const copy = layer.cloneNode(true) as SVGGElement;
    copy.querySelectorAll('.maha').forEach((g) => g.remove());
    copy.querySelectorAll('.nov').forEach((g) => g.classList.remove('nov'));
    small.replaceChildren(copy);
    slot.hidden = false;
  }
  function detach() {
    if (!slot || !field) return;
    slot.hidden = true;
    field.value = '';
    field.disabled = true;
  }

  const started = () => sheet.dataset.gotov !== undefined;
  function refresh() {
    showControls();
    caption.textContent = describeSize(active);
    sheet.setAttribute('aria-label', describeAll());
    if (started()) draw();
    if (attached()) attach();
    try { sessionStorage.setItem(STORE, serializeSketch(items)); } catch { /* Без хранилище скицата просто не се помни */ }
  }
  function select(item: Mebel) {
    active = item;
    showList();
    refresh();
  }
  /** Другата форма е друга мебел на листа: рисува се отначало, но с вече избраните цветове. */
  const lastSizes = new Map<Forma, number[]>();
  function changeForm(forma: Forma) {
    lastSizes.set(active.forma, active.razmeri);
    const next = withId(initialSketch(forma));
    // Връщане към предишната форма връща и нейните размери
    next.razmeri = [...(lastSizes.get(forma) ?? next.razmeri)];
    if (typeOf(next) === typeOf(active)) next.deseni = active.deseni;
    items[items.indexOf(active)] = next;
    select(next);
  }

  /** Под 10 е написано в метри: „3.2“ значи 320 см, а не най-малкият размер. */
  const typedSize = (input: HTMLInputElement) => {
    const raw = input.valueAsNumber;
    return Math.round(raw > 0 && raw < 10 ? raw * 100 : raw);
  };
  for (const [forma, rows] of walls) rows.forEach(({ slider, number }, i) => {
    const { min, max } = wallsOf(forma)[i]!;
    const set = (value: number) => { active.razmeri[i] = value; refresh(); };
    slider.addEventListener('input', () => { number.value = slider.value; set(Number(slider.value)); });
    // Пръст, който минава през плъзгача, за да скролне страницата, не сменя размера
    let held = 0;
    slider.addEventListener('pointerdown', () => { held = active.razmeri[i]!; });
    slider.addEventListener('pointercancel', () => { slider.value = String(held); number.value = String(held); set(held); });
    // Докато се пише, числото още може да е недовършено: взима се чак когато е в границите
    number.addEventListener('input', () => {
      const typed = number.valueAsNumber;
      if (Number.isInteger(typed) && typed >= min && typed <= max) set(typed);
    });
    number.addEventListener('change', () => {
      const typed = typedSize(number);
      const value = Number.isFinite(typed) ? Math.min(max, Math.max(min, typed)) : active.razmeri[i]!;
      number.value = String(value);
      set(value);
    });
  });
  section.addEventListener('change', ({ target }) => {
    if (!(target instanceof HTMLInputElement) || target.type !== 'radio') return;
    const zone = target.closest<HTMLElement>('[data-zona]');
    if (zone) {
      active.deseni[Number(zone.dataset.zona)] = (target.value || null) as Desen | null;
      refresh();
    } else changeForm(target.name === 'skitsa-mebel' ? formsOf(target.value as VidMebel)[0]! : (target.value as Forma));
  });
  addButton.addEventListener('click', () => {
    // Предлага се първият вид, който още го няма на листа
    const missing = (Object.keys(MEBELI) as VidMebel[]).find((v) => !items.some((m) => typeOf(m) === v)) ?? 'garderob';
    const item = withId(initialSketch(formsOf(missing)[0]!));
    items.push(item);
    select(item);
    find<HTMLInputElement>('[name="skitsa-mebel"]:checked').focus();
  });
  layer.addEventListener('click', ({ target }) => {
    const id = (target as Element).closest<SVGGElement>('[data-mebel]')?.dataset.g;
    const item = items.find((m) => m.id === id);
    if (item && item !== active) select(item);
  });

  find<HTMLAnchorElement>('[data-izprati-skitsa]').addEventListener('click', (event) => {
    if (!form || !slot) return;
    // След изпратено запитване формулярът е скрит. Тогава връзката просто води до секцията
    if (form.hidden) form.closest('[data-forma]')!.querySelector<HTMLButtonElement>('[data-novo]')!.click();
    event.preventDefault();
    if (!started()) start();
    attach();
    const needs = new Set(items.map((m) => MEBELI[typeOf(m)].nuzhda));
    const need = form.elements.namedItem('nuzhda') as HTMLSelectElement;
    need.value = needs.size > 1 ? 'Мебели за целия дом' : [...needs][0]!;
    need.dispatchEvent(new Event('input', { bubbles: true }));
    slot.scrollIntoView({ block: 'start' });
    slot.focus({ preventScroll: true });
  });
  slot?.querySelector('[data-mahni-skitsa]')!.addEventListener('click', () => {
    detach();
    (form!.elements.namedItem('ime') as HTMLInputElement).focus();
  });
  // „Ново запитване“ започва начисто
  form?.addEventListener('reset', detach);

  const seen = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) start(); }, { threshold: 0.25 });
  function start() {
    seen.disconnect();
    sheet.dataset.gotov = '';
    // Чертежът от сървъра е за без JavaScript. Оттук нататък листът се рисува тук
    layer.replaceChildren();
    draw();
  }
  showList();
  refresh();
  seen.observe(sheet);
}

document.querySelectorAll<HTMLElement>('[data-nachertayte]').forEach(setup);
