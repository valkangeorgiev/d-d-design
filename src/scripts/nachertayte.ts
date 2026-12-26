/** „Начертайте своите мебели“: изборът отдясно променя чертежа и цената, а бутонът го слага във формуляра. */
import { DOBAVKI, MATERIAL_OT, PLOSKOSTI, type Dobavka } from '@/data/tseni';
import { DESENI, describeSize, describeSketch, extrasOf, FORMI, formsOf, initialSketch, MEBELI, NAY_MNOGO, PARVA_FORMA, parseSketch, serializeSketch, STAYA, wallsOf, zonesOf, type Desen, type Forma, type Skitsa, type VidMebel } from '@/lib/skitsa';
import { countPieces, drawSketch } from '@/lib/skitsaChertezh';
import { extraPrice, formatPrice, materialPrice, priceOf } from '@/lib/tsena';
import type { Kategoriya } from '@/data/kategorii';

const SVG = 'http://www.w3.org/2000/svg';
const FADE_MS = 240;

/** pomni: размерите от другите форми на същата мебел, за да се върнат заедно с формата */
interface Mebel extends Skitsa { id: string; pomni: Map<Forma, number[]> }

function setup(section: HTMLElement): void {
  // Всяка страница помни своя чертеж: кухнята не се появява при гардеробите
  const page = section.dataset.nachertayte as Kategoriya;
  const store = `skitsa-${page}`;
  const own = section.dataset.vidMebel as VidMebel;
  const find = <T extends Element>(selector: string) => section.querySelector<T>(selector)!;
  const sheet = find<SVGSVGElement>('[data-list]');
  const layer = find<SVGGElement>('[data-parcheta]');
  const caption = find<HTMLElement>('[data-opis]');
  const chooser = find<HTMLElement>('[data-nova]');
  const panel = find<HTMLElement>('[data-tablo]');
  const removeButton = find<HTMLButtonElement>('[data-mahni]');
  /** Няма я, когато цените не се показват */
  const price = section.querySelector<HTMLOutputElement>('[data-tsena]');
  const cancelButton = find<HTMLButtonElement>('[data-otkaz]');
  const sendLink = find<HTMLAnchorElement>('[data-izprati-skitsa]');
  const undoButton = find<HTMLButtonElement>('[data-varni]');
  const addButton = find<HTMLButtonElement>('[data-dobavi]');

  let nextId = 0;
  const withId = (skitsa: Skitsa): Mebel => ({ ...skitsa, id: `mebel-${nextId++}`, pomni: new Map() });
  /** Скицата се пази до затварянето на раздела, за да не се губи при презареждане. */
  function restore(): Skitsa[] | null {
    try { return parseSketch(sessionStorage.getItem(store) ?? ''); } catch { return null; }
  }
  /** От страница на проект се идва с неговата мебел (?forma=ostrov). Вече започната скица не се заменя с нея */
  function firstForm(): Forma {
    const wanted = new URLSearchParams(location.search).get('forma') as Forma;
    return formsOf(own).includes(wanted) ? wanted : PARVA_FORMA[page];
  }
  const items: Mebel[] = (restore() ?? [initialSketch(firstForm())]).map(withId);
  let active = items[0]!;
  /** Частта от мебелта, която палитрата оцветява */
  let part = 0;
  const typeOf = (m: Skitsa): VidMebel => FORMI[m.forma].mebel;
  const nameOf = (m: Mebel) => STAYA[m.forma] ?? (typeOf(m) === own ? section.dataset.ime! : MEBELI[typeOf(m)].ime);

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

  const swatch = (desen: Desen | null) => find<HTMLInputElement>(`[name="skitsa-material"][value="${desen ?? ''}"]`);
  function paint(item: Mebel, group: SVGGElement) {
    item.deseni.forEach((desen, zone) => {
      const { ton, sharkaZa } = swatch(desen).dataset;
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
    for (const block of section.querySelectorAll<HTMLElement>('[data-za]')) block.hidden = block.dataset.za !== mebel;
    for (const group of section.querySelectorAll<HTMLElement>('[data-steni]')) group.hidden = group.dataset.steni !== active.forma;
    find<HTMLInputElement>(`[name="skitsa-forma-${mebel}"][value="${active.forma}"]`).checked = true;
    walls.get(active.forma)!.forEach(({ slider, number }, i) => {
      const value = String(active.razmeri[i]);
      // Полето, в което се пише в момента, не се пипа
      if (number !== document.activeElement) number.value = value;
      if (slider !== document.activeElement) slider.value = value;
    });
    section.querySelectorAll<HTMLInputElement>(`[name="skitsa-chast-${mebel}"]`).forEach((input, zone) => {
      const desen = active.deseni[zone]!;
      const mark = input.parentElement!.querySelector<HTMLElement>('[data-chast-mostra]')!;
      input.checked = zone === part;
      mark.textContent = desen ? '' : '?';
      mark.style.backgroundColor = swatch(desen).dataset.ton ?? '';
      mark.style.backgroundImage = desen ? `url("${swatch(desen).parentElement!.querySelector('img')!.src}")` : '';
    });
    const chosen = active.deseni[part]!;
    swatch(chosen).checked = true;
    find<HTMLElement>('[data-chast-ime]').textContent = zonesOf(active.forma)[part]!;
    const worktop = mebel === 'kuhnya' && part === 2;
    find<HTMLElement>('[data-izbran]').textContent = !chosen ? 'още не знам' : worktop ? DESENI[chosen] : `${DESENI[chosen]}, ${PLOSKOSTI[MATERIAL_OT[chosen]]}`;
    // Горният ред на кухнята също е от вратички
    const kind = worktop ? '2' : mebel === 'kuhnya' || part === 0 ? '0' : '1';
    for (const group of section.querySelectorAll<HTMLElement>('[data-grupa]')) {
      group.hidden = !group.dataset.zaChast!.split(' ').includes(kind);
      const extra = materialPrice(active, part, group.dataset.grupa as Desen);
      const tag = group.querySelector('[data-grupa-tsena]');
      if (tag) tag.textContent = worktop ? '' : extra[1] ? `+${formatPrice(extra)}` : 'влиза в цената';
    }
    find<HTMLElement>('[data-za-plota]').hidden = !worktop || !price;
    showPhoto(swatch(chosen));

    find<HTMLInputElement>(`[name="skitsa-plot"][value="${active.dobavki.find((d) => DOBAVKI[d].plot) ?? ''}"]`).checked = true;
    for (const label of section.querySelectorAll<HTMLElement>('[data-dobavka]')) {
      const dobavka = label.dataset.dobavka as Dobavka;
      const extra = extraPrice(active, dobavka);
      label.hidden = !extrasOf(mebel).includes(dobavka) || extra[1] === 0;
      label.querySelector('input')!.checked = active.dobavki.includes(dobavka);
      const tag = label.querySelector('[data-dobavka-tsena]');
      if (tag) tag.textContent = formatPrice(extra);
    }
  }
  /** Рисунката не показва материала, какъвто е на живо. Затова до него стои готов проект със същия. */
  const photo = find<HTMLElement>('[data-nazhivo]');
  function showPhoto({ dataset }: HTMLInputElement) {
    photo.hidden = !dataset.foto;
    if (!dataset.foto) return;
    const image = photo.querySelector('img')!;
    if (image.getAttribute('src') !== dataset.foto) {
      image.src = dataset.foto;
      image.alt = dataset.alt!;
    }
    const link = photo.querySelector<HTMLAnchorElement>('[data-nazhivo-ime]')!;
    link.textContent = dataset.proekt!;
    link.href = dataset.href!;
    photo.querySelector('[data-nazhivo-kade]')!.textContent = dataset.kade ? `От този материал там: ${dataset.kade}.` : '';
  }
  /** Отворен ли е изборът на още една мебел */
  let choosing = false;
  function showTabs() {
    const rows = find<HTMLUListElement>('[data-mebeli]');
    const template = find<HTMLTemplateElement>('[data-red]');
    // Номерът е мястото: след изтриване следващите се преместват напред
    rows.replaceChildren(...items.map((item, i) => {
      const row = template.content.cloneNode(true) as DocumentFragment;
      const pick = row.querySelector<HTMLButtonElement>('[data-izberi]')!;
      pick.textContent = `${i + 1}. ${nameOf(item)}`;
      pick.setAttribute('aria-pressed', String(item === active && !choosing));
      pick.addEventListener('click', () => { select(item); focusTab(); });
      return row;
    }));
    const full = items.length >= NAY_MNOGO;
    addButton.hidden = full;
    find<HTMLElement>('[data-palno]').hidden = !full;
    find<HTMLElement>('[data-upravlenie]').hidden = items.length === 1;
    addButton.setAttribute('aria-expanded', String(choosing));
    chooser.hidden = !choosing;
    panel.hidden = choosing;
  }
  /** Разделите се правят наново при всяка промяна, затова фокусът се връща на избрания */
  const focusTab = () => section.querySelector<HTMLElement>('[data-izberi][aria-pressed="true"]')?.focus({ preventScroll: true });

  /** Изтритото може да се върне до следващата такава промяна */
  let undo: (() => void) | null = null;
  function offerUndo(text: string, action: (() => void) | null) {
    undo = action;
    find<HTMLElement>('[data-varnato] span').textContent = text;
    undoButton.hidden = !action;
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
    slot.querySelector('[data-skitsa-tsena]')!.textContent = price ? `Ориентировъчна цена: ${price.textContent}` : '';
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

  let ready = false;
  const started = () => sheet.dataset.gotov !== undefined;
  function refresh() {
    showControls();
    caption.textContent = describeSize(active);
    find<HTMLElement>('[data-pobira]').textContent = countPieces(active);
    if (price) price.textContent = formatPrice(priceOf(items));
    sheet.setAttribute('aria-label', describeAll());
    if (started()) draw();
    if (attached()) attach();
    // Законът позволява запис без питане само за поискано от човека: докато не е пипнал скицата, нищо не се пази
    if (ready) try { sessionStorage.setItem(store, serializeSketch(items)); } catch { /* Без хранилище скицата просто не се помни */ }
  }
  function select(item: Mebel) {
    if (typeOf(item) !== typeOf(active)) part = 0;
    active = item;
    choosing = false;
    showTabs();
    refresh();
  }
  /** Другата форма е друга мебел на листа: рисува се отначало, но с вече избраните цветове. */
  function changeForm(forma: Forma) {
    const next = { ...withId(initialSketch(forma)), pomni: active.pomni.set(active.forma, active.razmeri), deseni: active.deseni, dobavki: active.dobavki };
    // Връщане към предишната форма връща и нейните размери
    next.razmeri = [...(active.pomni.get(forma) ?? next.razmeri)];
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
    if (!(target instanceof HTMLInputElement) || !['radio', 'checkbox'].includes(target.type)) return;
    if (target.name === 'skitsa-plot') {
      active.dobavki = active.dobavki.filter((d) => !DOBAVKI[d].plot);
      if (target.value) active.dobavki.push(target.value as Dobavka);
      refresh();
    } else if (target.name === 'skitsa-dobavka') {
      active.dobavki = active.dobavki.filter((d) => d !== target.value);
      if (target.checked) active.dobavki.push(target.value as Dobavka);
      refresh();
    } else if (target.hasAttribute('data-chast')) {
      part = Number(target.value);
      showControls();
    } else if (target.closest('[data-palitra]')) {
      active.deseni[part] = (target.value || null) as Desen | null;
      refresh();
    } else changeForm(target.value as Forma);
  });
  addButton.addEventListener('click', () => { choosing = !choosing; showTabs(); });
  cancelButton.addEventListener('click', () => { select(active); focusTab(); });
  chooser.addEventListener('click', ({ target }) => {
    const button = (target as Element).closest<HTMLButtonElement>('[data-vid]');
    if (!button) return;
    const item = withId(initialSketch(formsOf(button.value as VidMebel)[0]!));
    items.push(item);
    offerUndo('', null);
    select(item);
    focusTab();
  });
  removeButton.addEventListener('click', () => {
    const old = active;
    const place = items.indexOf(old);
    const name = nameOf(old);
    items.splice(place, 1);
    offerUndo(`Изтрихте: ${name}.`, () => { items.splice(place, 0, old); select(old); });
    select(items[Math.min(place, items.length - 1)]!);
    focusTab();
  });
  undoButton.addEventListener('click', () => {
    undo?.();
    offerUndo('', null);
    focusTab();
  });
  layer.addEventListener('click', ({ target }) => {
    const id = (target as Element).closest<SVGGElement>('[data-mebel]')?.dataset.g;
    const item = items.find((m) => m.id === id);
    if (item && (item !== active || choosing)) select(item);
  });

  sendLink.addEventListener('click', (event) => {
    if (!form || !slot) return;
    // След изпратено запитване формулярът е скрит. Тогава връзката просто води до секцията
    if (form.hidden) form.closest('[data-forma]')!.querySelector<HTMLButtonElement>('[data-novo]')!.click();
    event.preventDefault();
    if (!started()) start();
    attach();
    const needs = new Set(items.map((m) => (typeOf(m) === own ? section.dataset.nuzhda! : MEBELI[typeOf(m)].nuzhda)));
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
  showTabs();
  refresh();
  ready = true;
  seen.observe(sheet);
}

document.querySelectorAll<HTMLElement>('[data-nachertayte]').forEach(setup);
