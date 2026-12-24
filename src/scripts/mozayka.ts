/**
 * Снимките при скрол: колоните се движат с различна скорост, всяка снимка влиза по-едра и се намества,
 * а последната в Mozayka.astro спира под менюто и порасва на цял екран.
 *
 * Всяка мрежа с data-mozayka участва. Крайното положение е обикновената подредба от CSS, затова
 * без скрипт и при намалено движение всичко си е на мястото.
 */
interface Tile { el: HTMLElement; top: number; height: number; from: number; origin: string }
interface Last { li: HTMLElement; screen: HTMLElement; photo: HTMLElement; top: number; grow: number; w: number; h: number; tileW: number; tileH: number; from: number }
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
  let vh = innerHeight;
  let shown = scrollY;
  let raf = 0;
  let time = 0;

  function measure() {
    vh = innerHeight;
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
          li: lastLi, screen, photo: screen.querySelector('[data-platno-raste]')!,
          top: pageTop(lastLi) + pad - parseFloat(getComputedStyle(screen).top), grow: Math.max(1, lastLi.offsetHeight - pad - h - vh * 0.35),
          w, h, tileW: (sample?.offsetWidth || w) * fit, tileH: (sample?.offsetHeight || h) * fit, from: -pad,
        };
        grid.end = Math.min(grid.end, grid.last.top - 1);
      }
      el.dataset.gotova = '';
      return grid;
    });
  }

  function paint(y: number) {
    for (const { tiles, begin, end, last } of grids) {
      const p = clamp((y - begin) / Math.max(1, end - begin));
      const away = (1 - p) ** 1.5;
      for (const { el, top, height, from, origin } of tiles) {
        const move = from * away;
        if (top + move + height < y - vh || top + move > y + 2 * vh) continue;
        const enter = clamp((y + vh - top - move) / (vh * 0.7));
        const scale = 1 + 0.3 * (1 - enter) ** 2;
        el.style.transformOrigin = origin;
        el.style.transform = move || scale !== 1 ? `translate3d(0,${move.toFixed(1)}px,0) scale(${scale.toFixed(4)})` : '';
      }
      if (!last) continue;
      const { photo, w, h, tileW, tileH } = last;
      const t = 1 - (1 - clamp((y - last.top) / last.grow)) ** 1.8;
      const width = mix(tileW, w, t), height = mix(tileH, h, t);
      const scale = Math.max(width / w, height / h);
      const x = (w - width / scale) / 2, cut = (h - height / scale) / 2;
      const enter = clamp((y + vh - last.top - last.from * away) / (vh * 0.7));
      const settle = t > 0 ? 1 : 1 + 0.2 * (1 - enter) ** 2;
      photo.style.transform = `translate3d(0,${(last.from * away - cut * scale * settle).toFixed(1)}px,0) scale(${(scale * settle).toFixed(4)})`;
      photo.style.clipPath = t >= 1 ? '' : `inset(${cut.toFixed(1)}px ${x.toFixed(1)}px)`;
      last.screen.style.setProperty('--nad', smooth(clamp((t - 0.8) / 0.2)).toFixed(3));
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

  const again = () => { measure(); queue(); };
  measure();
  paint(shown);
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', again);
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
