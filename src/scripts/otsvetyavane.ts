/** Моливът, който оцветява сглобен чертеж до снимка (nachalo/KamSnimka.astro). Кога, казва scripts/sglobyavane.ts. */
import { clamp01, colourIn, context, loadImage, Mask, rasterise } from '@/lib/ozhivyavane';

interface Settings { kade: [number, number]; izrez: [number, number, number, number]; karta: string; snimka: string }
export interface Pencil { load(): void; draw(p: number): void }

/** Чертежът, както изглежда сглобен. Стените му са бели, за да изчезнат при умножаването върху снимката. */
function finished(svg: SVGSVGElement, width: number, height: number): SVGSVGElement {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute('width', String(width));
  copy.setAttribute('height', String(height));
  copy.setAttribute('style', `fill:#fff;stroke:${getComputedStyle(svg).stroke};stroke-linecap:round;stroke-linejoin:round`);
  copy.querySelectorAll('g').forEach((g) => { g.removeAttribute('style'); g.removeAttribute('transform'); });
  copy.querySelectorAll('path').forEach((path) => {
    path.removeAttribute('style');
    if (path.classList.contains('linii')) path.setAttribute('fill', 'none');
  });
  return copy;
}

export function pencilFor(svg: SVGSVGElement): Pencil | undefined {
  const canvas = svg.parentElement!.querySelector<HTMLCanvasElement>('canvas[data-otsvetyavane]');
  const out = canvas?.getContext('2d');
  if (!canvas || !out) return undefined;
  const { kade: [from, to], izrez: crop, karta, snimka } = JSON.parse(canvas.dataset.otsvetyavane!) as Settings;
  let photo: HTMLImageElement | undefined;
  let mask: Mask | undefined;
  let lines: HTMLImageElement | undefined;
  let layer = context(1, 1);
  let t = 0;
  let requested = false;

  const paint = () => {
    if (t > 0 && photo && mask) colourIn(out, layer, t, { photo, mask, lines, crop, blend: 'multiply' });
    else out.clearRect(0, 0, canvas.width, canvas.height);
  };
  /** Над 1400 px разликата не се вижда, а рисуването се бави */
  const fit = async () => {
    const width = Math.round(Math.min(canvas.clientWidth * Math.min(devicePixelRatio, 2), 1400));
    if (!width || width === canvas.width) return;
    canvas.width = width;
    canvas.height = Math.round((width * canvas.clientHeight) / canvas.clientWidth);
    layer = context(canvas.width, canvas.height);
    paint();
    const drawn = await rasterise(finished(svg, canvas.width, canvas.height)).catch(() => undefined);
    if (drawn && width === canvas.width) { lines = drawn; paint(); }
  };
  let timer = 0;
  // Докато прозорецът се влачи, размерът се мени на всеки кадър. Изчакваме да спре
  const watch = new ResizeObserver(() => { clearTimeout(timer); timer = window.setTimeout(fit, 150); });

  return {
    load() {
      if (requested) return;
      requested = true;
      Promise.all([loadImage(snimka), loadImage(karta)]).then(async ([picture, map]) => {
        mask = new Mask(map);
        photo = picture;
        await fit();
        watch.observe(canvas);
        paint();
      }).catch(() => { requested = false; }); // остава чертежът, а при следващо минаване опитваме пак
    },
    draw(p) {
      const next = clamp01((p - from) / (to - from));
      if (next === t) return;
      t = next;
      paint();
    },
  };
}
