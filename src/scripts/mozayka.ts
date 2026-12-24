/**
 * Снимките при скрол: колоните се движат с различна скорост, всяка снимка влиза по-едра и се намества,
 * а последната в Mozayka.astro спира под менюто и порасва на цял екран.
 *
 * Всяка мрежа с data-mozayka участва. Крайното положение е обикновената подредба от CSS, затова
 * без скрипт и при намалено движение всичко си е на мястото.
 */
interface Tile { el: HTMLElement; top: number; height: number; from: number; origin: string }
interface Last { li: HTMLElement; screen: HTMLElement; photo: HTMLElement; inner: HTMLElement; nad: string; top: number; grow: number; w: number; h: number; tileW: number; tileH: number; from: number }
interface Grid { el: HTMLElement; tiles: Tile[]; begin: number; end: number; last?: Last }

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Място в страницата без преместванията от transform. */
function pageTop(el: HTMLElement): number {
  let top = 0;
  for (let at: HTMLElement | null = el; at; at = at.offsetParent as HTMLElement | null) top += at.offsetTop;
  return top;
}

const found = [...document.querySelectorAll<HTMLElement>('[data-mozayka]')];
if (found.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let grids: Grid[] = [];
  // На телефон адресната лента се крие и показва при скрол и сменя innerHeight. Ако го следим, снимките подскачат
  const touch = matchMedia('(pointer: coarse)').matches;
  let vw = innerWidth;
  let vh = innerHeight;
  let shown = scrollY;
  let raf = 0;
  let time = 0;

  function measure() {
    if (!touch || innerWidth !== vw) { vw = innerWidth; vh = innerHeight; }
    grids = found.map((el) => {
      const lastLi = el.querySelector<HTMLElement>(':scope > [data-posledna]');
      const items = [...el.children].filter((li): li is HTMLElement => li !== lastLi && (li as HTMLElement).offsetWidth > 0);
      const lefts = [...new Set(items.map((li) => li.offsetLeft))].sort((a, b) => a - b);
      const top = pageTop(el);
      const tiles = items.map((li): Tile => {
        const column = lefts.indexOf(li.offsetLeft);
        const lowered = parseFloat(getComputedStyle(li).marginTop) || 0;
        const side = column === 0 ? '100%' : column === lefts.length - 1 ? '0%' : '50%';
        // Свалената колона тръгва от реда на съседните и изостава; другите тръгват малко по-ниско и я изпреварват
        const from = lefts.length < 2 ? 0 : lowered > 0 ? -lowered : li.offsetWidth * (column % 2 ? 0.34 : 0.12);
        return { el: li, top: pageTop(li), height: li.offsetHeight, from, origin: `${side} 0` };
      });
      const deepest = Math.max(...tiles.map((t) => t.top));
      const grid: Grid = { el, tiles, begin: top - vh, end: lastLi ? deepest - vh * 0.35 : Math.max(top - vh + 1, top + el.offsetHeight - vh) };
      if (lastLi) {
        const screen = lastLi.querySelector<HTMLElement>('[data-ekran]')!;
        const pad = parseFloat(getComputedStyle(lastLi).paddingTop) || 0;
        const sample = items[0]?.querySelector<HTMLElement>('.ramka') ?? items[0];
        const w = screen.clientWidth, h = screen.clientHeight;
        const fit = Math.min(1, (h * 0.8) / (sample?.offsetHeight || h));
        grid.last = {
          li: lastLi, screen, photo: screen.querySelector('[data-platno-raste]')!, inner: screen.querySelector('[data-platno-vatre]')!, nad: '',
          top: pageTop(lastLi) + pad - parseFloat(getComputedStyle(screen).top), grow: Math.max(1, lastLi.offsetHeight - pad - h - vh * 0.35),
          w, h, tileW: (sample?.offsetWidth || w) * fit, tileH: (sample?.offsetHeight || h) * fit, from: -pad,
        };
        grid.end = Math.min(grid.end, grid.last.top - 1);
      }
      el.dataset.gotova = '';
      return grid;
    });
  }

  const awayAt = ({ begin, end }: Grid, y: number) => (1 - clamp((y - begin) / Math.max(1, end - begin))) ** 1.5;

  function tileAt({ top, from }: Tile, away: number, y: number) {
    const move = from * away;
    const enter = clamp((y + vh - top - move) / (vh * 0.7));
    return { move, scale: 1 + 0.3 * (1 - enter) ** 2 };
  }

  /**
   * Рамката се разтяга, а снимката в нея се свива обратно, за да не се изкривява. Само transform: изрязването
   * с clip-path прерисува снимката на всеки кадър и на телефон тя трепери.
   */
  function lastAt(last: Last, away: number, y: number) {
    const { w, h, tileW, tileH } = last;
    const t = 1 - (1 - clamp((y - last.top) / last.grow)) ** 1.8;
    const sx = mix(tileW, w, t) / w, sy = mix(tileH, h, t) / h;
    const scale = Math.max(sx, sy);
    const enter = clamp((y + vh - last.top - last.from * away) / (vh * 0.7));
    const settle = t > 0 ? 1 : 1 + 0.2 * (1 - enter) ** 2;
    return {
      photo: `translate3d(0,${(last.from * away).toFixed(2)}px,0) scale(${(sx * settle).toFixed(5)},${(sy * settle).toFixed(5)})`,
      inner: `scale(${(scale / sx).toFixed(5)},${(scale / sy).toFixed(5)})`,
      nad: smooth(clamp((t - 0.8) / 0.2)),
    };
  }

  function paint(y: number) {
    for (const grid of grids) {
      const { tiles, last } = grid;
      const away = awayAt(grid, y);
      for (const tile of tiles) {
        const { el, top, height, origin } = tile;
        const { move, scale } = tileAt(tile, away, y);
        if (top + move + height < y - vh || top + move > y + 2 * vh) continue;
        el.style.transformOrigin = origin;
        el.style.transform = move || scale !== 1 ? `translate3d(0,${move.toFixed(1)}px,0) scale(${scale.toFixed(4)})` : '';
      }
      if (!last) continue;
      const now = lastAt(last, away, y);
      last.photo.style.transform = now.photo;
      last.inner.style.transform = now.inner;
      const nad = now.nad.toFixed(3);
      if (nad !== last.nad) { last.nad = nad; last.screen.style.setProperty('--nad', nad); }
    }
  }

  /**
   * На телефон същото движение се дава на браузъра като анимация по скрола. Тя върви заедно с пръста,
   * дори когато скриптовете изостават. Където я няма, остава paint().
   */
  const Timeline = (window as unknown as { ScrollTimeline?: new (o: object) => AnimationTimeline }).ScrollTimeline;
  const native = touch && !!Timeline && 'rangeStart' in Animation.prototype && CSS.supports('animation-timeline: scroll()');
  let running: Animation[] = [];

  function bind() {
    for (const animation of running) animation.cancel();
    running = [];
    const timeline = new Timeline!({ source: document.documentElement, axis: 'block' });
    const run = (el: Element, from: number, to: number, frame: (y: number) => Keyframe, pseudoElement?: string) => {
      const steps = Math.max(2, Math.ceil((to - from) / 24));
      const frames = Array.from({ length: steps + 1 }, (_, i) => frame(from + ((to - from) * i) / steps));
      running.push(el.animate(frames, { timeline, fill: 'both', easing: 'linear', rangeStart: `${from}px`, rangeEnd: `${to}px`, pseudoElement } as KeyframeAnimationOptions));
    };
    for (const grid of grids) {
      const { tiles, last } = grid;
      const begin = Math.max(0, grid.begin);
      for (const tile of tiles) {
        tile.el.style.transformOrigin = tile.origin;
        run(tile.el, begin, Math.max(begin + 1, grid.end, tile.top + Math.max(0, tile.from) - vh * 0.3), (y) => {
          const { move, scale } = tileAt(tile, awayAt(grid, y), y);
          return { transform: `translate3d(0,${move.toFixed(2)}px,0) scale(${scale.toFixed(5)})` };
        });
      }
      if (!last) continue;
      const end = last.top + last.grow;
      const at = (y: number) => lastAt(last, awayAt(grid, y), y);
      const nad = last.screen.querySelector('[data-nad]')!;
      last.screen.style.setProperty('--nad', '1');
      run(last.photo, begin, end, (y) => ({ transform: at(y).photo }));
      run(last.inner, begin, end, (y) => ({ transform: at(y).inner }));
      run(last.inner, last.top, end, (y) => ({ opacity: at(y).nad }), '::after');
      run(nad, last.top, end, (y) => ({ opacity: at(y).nad, transform: `translate3d(0,${((1 - at(y).nad) * 40).toFixed(1)}px,0)` }));
    }
  }

  function step(now: number) {
    raf = 0;
    const dt = Math.min(60, now - time);
    time = now;
    const gap = scrollY - shown;
    // При скок (линк, връщане назад) не догонваме през цялата страница
    shown = Math.abs(gap) < 0.4 || Math.abs(gap) > vh * 1.5 ? scrollY : shown + gap * (1 - Math.exp(-dt / 85));
    paint(shown);
    if (shown !== scrollY) queue();
  }
  const queue = () => { raf ||= requestAnimationFrame(step); };

  const again = () => { measure(); if (native) bind(); else queue(); };
  measure();
  if (native) bind();
  else {
    paint(shown);
    addEventListener('scroll', queue, { passive: true });
  }
  addEventListener('resize', () => { if (!touch || innerWidth !== vw) again(); });
  // Филтър, шрифтове и отворени въпроси местят всичко надолу
  new ResizeObserver(again).observe(document.querySelector('main')!);

  // С клавиатура бутонът върху голямата снимка трябва да се вижда
  for (const el of found) {
    el.querySelector('[data-nad]')?.addEventListener('focusin', () => {
      const last = grids.find((g) => g.el === el)?.last;
      if (last && scrollY < last.top + last.grow) scrollTo({ top: last.top + last.grow + 2, behavior: 'instant' });
    });
  }
}

export {};
