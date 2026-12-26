/**
 * Зареждане от 0 до 100: скицата се чертае черта по черта толкова, колкото вече е дошло.
 * Текстът, бутоните и менюто са на екрана от самото начало. Накрая до скицата идват бележките по нея.
 *
 * Класът zarezhda се слага в <head> на началната страница (index.astro), преди да се е показало каквото и да е.
 */
import { shownScene } from './hero';

/** Толкова трае рисуването, ако всичко е дошло веднага. */
const DRAW_MS = 2800;
/** Повече не държим никого: останалото се дозарежда, докато човек чете. */
const LIMIT_MS = 7000;
/** Колко остават готовата скица и 100 %, преди да дойдат бележките. */
const HOLD_MS = 350;
/** Появата на бележките след края. */
const REVEAL_MS = 2600;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Връща функция, на която се казва каква част (0–1) е заредена, или undefined, ако няма да има зареждане. */
export function startLoader(root: HTMLElement): ((part: number) => void) | undefined {
  const html = document.documentElement;
  if (!html.classList.contains('zarezhda')) return undefined;
  const counter = root.querySelector<HTMLElement>('[data-broyach]')!;
  const scene = shownScene(root);
  const paths = [...scene.querySelectorAll<SVGPathElement>('[data-osnova] path')];

  // Първите линии са стаята (излизат извън листа). Чертаят се успоредно с кухнята, за да тръгне тя веднага
  const { width, height } = scene.querySelector<SVGSVGElement>('[data-skitsa]')!.viewBox.baseVal;
  const kitchenAt = Math.max(0, paths.findIndex((path) => {
    const box = path.getBBox();
    return box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height;
  }));
  const strokes = [paths.slice(0, kitchenAt), paths.slice(kitchenAt)].flatMap((group) => {
    // Дългите линии се теглят по-дълго, но и най-късата да се види. Дължината се чете веднъж
    let total = 0;
    const timed = group.map((path) => {
      const time = Math.min(600, Math.max(60, path.getTotalLength()));
      total += time;
      return { path, from: total - time, time: time * 2.5 };
    });
    const span = Math.max(1, ...timed.map((stroke) => stroke.from + stroke.time));
    return timed.map((stroke) => ({ path: stroke.path, from: stroke.from / span, time: stroke.time / span, drawn: -1 }));
  });

  let loaded = 0;
  let shown = 0;
  let hurry = 1;
  let last = 0;
  let begun = 0;
  const skipOn = ['wheel', 'touchmove', 'keydown', 'pointerdown', 'scroll'] as const;
  /** Който вече иска да ползва страницата, не чака. */
  const skip = () => { loaded = 1; hurry = 7; };

  const draw = (p: number) => {
    for (const stroke of strokes) {
      const drawn = clamp01((p - stroke.from) / stroke.time);
      if (drawn === stroke.drawn) continue;
      stroke.drawn = drawn;
      stroke.path.style.strokeDashoffset = String(1.05 * (1 - drawn));
    }
    counter.textContent = String(Math.round(p * 100));
  };

  const finish = () => {
    for (const type of skipOn) removeEventListener(type, skip);
    html.classList.remove('zarezhda');
    html.classList.add('zaredeno');
    for (const { path } of strokes) path.style.removeProperty('stroke-dashoffset');
    setTimeout(() => html.classList.remove('zaredeno'), REVEAL_MS);
  };

  const step = (now: number) => {
    // Предпазителят в <head> може вече да е пуснал страницата
    if (!html.classList.contains('zarezhda')) { finish(); return; }
    begun ||= now;
    const dt = last ? Math.min(60, now - last) : 16;
    last = now;
    if (now - begun > LIMIT_MS) skip();
    shown = Math.min(loaded, shown + (dt / DRAW_MS) * hurry);
    draw(shown);
    if (shown >= 1) setTimeout(finish, hurry > 1 ? 0 : HOLD_MS);
    else requestAnimationFrame(step);
  };

  for (const type of skipOn) addEventListener(type, skip, { passive: true });
  requestAnimationFrame(step);
  return (part) => { loaded = Math.max(loaded, clamp01(part)); };
}
