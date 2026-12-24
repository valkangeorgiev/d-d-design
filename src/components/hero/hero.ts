/**
 * Началният екран: скица, която се дорисува, и кухня, която се сглобява върху нея при скрол.
 *
 * Кога се появява всяка част идва от /hero/karta.png (прави я `npm run hero`):
 * червено = кога мястото е готово, зелено = кога започва да се строи. Затова тук никъде
 * не се предполага посока или брой кадри.
 */
const TIMING = {
  /** част от скрола, в която се дорисуват детайлите на скицата */
  drawEnd: 0.22,
  buildStart: 0.12,
  buildEnd: 0.86,
};
/** Колко меки са ръбовете на частите, докато се появяват (част от сглобяването). */
const SOFT_START = 0.03;
const SOFT_END = 0.1;
/** Каква част от оставащото разстояние минава за 1/60 секунда. */
const FOLLOW = 0.18;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => v * v * (3 - 2 * v);

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  await img.decode();
  return img;
}

interface BuildMap { start: Uint8Array; end: Uint8Array; width: number; height: number }

function readMap(img: HTMLImageElement): BuildMap {
  const { naturalWidth: width, naturalHeight: height } = img;
  const ctx = context(width, height, true);
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, width, height);
  const start = new Uint8Array(width * height);
  const end = new Uint8Array(width * height);
  for (let i = 0; i < start.length; i++) {
    end[i] = data[i * 4];
    start[i] = data[i * 4 + 1];
  }
  return { start, end, width, height };
}

function context(width: number, height: number, readback = false): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', { willReadFrequently: readback })!;
}

/** Маска: къде вече е „станало“ при време t. */
class Mask {
  readonly ctx: CanvasRenderingContext2D;
  private readonly pixels: ImageData;
  constructor(private readonly times: Uint8Array, map: BuildMap, private readonly soft: number) {
    this.ctx = context(map.width, map.height);
    this.pixels = this.ctx.createImageData(map.width, map.height);
  }
  update(t: number): HTMLCanvasElement {
    const { data } = this.pixels;
    const lookup = new Uint8ClampedArray(256);
    for (let v = 0; v < 256; v++) lookup[v] = 255 * smooth(clamp01((t * (1 + this.soft) - v / 255) / this.soft));
    for (let i = 0; i < this.times.length; i++) data[i * 4 + 3] = lookup[this.times[i]];
    this.ctx.putImageData(this.pixels, 0, 0);
    return this.ctx.canvas;
  }
}

/** Пуска браузъра да обработи скрол и докосване между тежките стъпки. */
const breathe = () => new Promise((done) => setTimeout(done));

/** report получава каква част от началния екран е дошла (0–1); има го само докато върви зареждането. */
export function startHero(root: HTMLElement, report?: (part: number) => void): void {
  const scene = root.querySelector<HTMLElement>('[data-stsena]')!;
  const svg = root.querySelector<SVGSVGElement>('[data-skitsa]')!;
  const canvas = root.querySelector<HTMLCanvasElement>('[data-platno]')!;
  const details = [...root.querySelectorAll<SVGPathElement>('[data-detayli] path')];
  const out = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // Без платно няма анимация: страницата показва скицата и готовата снимка
  if (!out) { document.documentElement.classList.remove('js', 'zarezhda'); return; }

  const count = Number(root.dataset.kadri);
  const aspect = scene.style.getPropertyValue('--ar');
  const frames: (HTMLImageElement | undefined)[] = new Array(count);
  let photo: HTMLImageElement | undefined;
  let lines: HTMLImageElement | undefined;
  let startMask: Mask | undefined;
  let endMask: Mask | undefined;
  let layer = context(1, 1);

  let top = 0;
  let travel = 1;
  let target = 0;
  let shown = -1;
  let raf = 0;
  let lastTime = 0;
  let dirty = true;
  let requested = false;

  const measure = () => {
    top = root.getBoundingClientRect().top + scrollY;
    const pin = root.firstElementChild as HTMLElement;
    top -= parseFloat(getComputedStyle(pin).top) || 0;
    travel = Math.max(1, root.offsetHeight - pin.offsetHeight);
    // Снимката е широка 1076 px, повече пиксели няма какво да покажат
    const w = Math.max(1, Math.round(Math.min(scene.clientWidth * Math.min(devicePixelRatio, 2), 1400)));
    const h = Math.round((w * scene.clientHeight) / Math.max(1, scene.clientWidth));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      layer = context(w, h);
    }
    dirty = true;
  };

  const readScroll = () => { target = clamp01((scrollY - top) / travel); };

  const nearestFrame = (index: number) => {
    for (let d = 0; d < count; d++) {
      const hit = frames[index - d] ?? frames[index + d];
      if (hit) return hit;
    }
    return undefined;
  };

  /** Рисува в междинния слой и го изрязва по маската. */
  const paint = (mask: HTMLCanvasElement, mode: 'destination-in' | 'destination-out', draw: (ctx: CanvasRenderingContext2D) => void, alpha = 1) => {
    const { width: w, height: h } = canvas;
    layer.globalCompositeOperation = 'source-over';
    layer.globalAlpha = 1;
    layer.clearRect(0, 0, w, h);
    draw(layer);
    layer.globalAlpha = 1;
    layer.globalCompositeOperation = mode;
    layer.drawImage(mask, 0, 0, w, h);
    out.globalAlpha = alpha;
    out.drawImage(layer.canvas, 0, 0);
    out.globalAlpha = 1;
  };

  const drawBuild = (t: number) => {
    const { width: w, height: h } = canvas;
    out.clearRect(0, 0, w, h);
    if (t <= 0 || !photo || !startMask || !endMask) return;
    if (t >= 1) { out.drawImage(photo, 0, 0, w, h); return; }

    const started = startMask.update(t);
    const finished = endMask.update(t);
    const at = t * (count - 1);
    const from = nearestFrame(Math.floor(at));
    const to = nearestFrame(Math.ceil(at));
    if (from) {
      paint(started, 'destination-in', (ctx) => {
        ctx.drawImage(from, 0, 0, w, h);
        if (to && to !== from) { ctx.globalAlpha = at % 1; ctx.drawImage(to, 0, 0, w, h); }
      });
      // Моливът остава върху частите, докато не застанат на мястото си
      if (lines) paint(started, 'destination-in', (ctx) => {
        ctx.drawImage(lines!, 0, 0, w, h);
        ctx.globalCompositeOperation = 'destination-out';
        ctx.drawImage(finished, 0, 0, w, h);
      }, 0.55);
    }
    paint(finished, 'destination-in', (ctx) => ctx.drawImage(photo!, 0, 0, w, h));
  };

  const drawDetails = (p: number) => {
    const at = (p / TIMING.drawEnd) * (details.length + 14);
    details.forEach((path, i) => { path.style.strokeDashoffset = String(1.05 * (1 - clamp01((at - i) / 14))); });
  };

  const render = (p: number) => {
    drawDetails(p);
    const t = clamp01((p - TIMING.buildStart) / (TIMING.buildEnd - TIMING.buildStart));
    drawBuild(t);
    scene.style.setProperty('--razmer', String(1 - clamp01((p - 0.78) / 0.05)));
    scene.style.setProperty('--belezhka-plot', String(1 - clamp01((p - 0.1) / 0.06)));
    scene.style.setProperty('--gotova', String(clamp01((p - 0.86) / 0.05)));
  };

  const tick = (now: number) => {
    raf = 0;
    if (calm.matches) return;
    const dt = lastTime ? Math.min(64, now - lastTime) : 16.7;
    lastTime = now;
    const gap = target - shown;
    const next = Math.abs(gap) < 0.0006 ? target : shown + gap * (1 - (1 - FOLLOW) ** (dt / 16.7));
    if (next !== shown || dirty) {
      shown = next;
      dirty = false;
      render(shown);
    }
    if (shown !== target) schedule();
    else lastTime = 0; // спряло е: следващото тръгване не е закъснял кадър
  };
  const schedule = () => {
    if (raf) return;
    raf = requestAnimationFrame(tick);
  };
  /** Без догонване: при отваряне, презареждане и завъртане. */
  const jump = () => { measure(); readScroll(); shown = target; dirty = true; schedule(); refitSoon(); };

  /** За каква големина и дебелина е начертана скицата в момента */
  let sketchKey = '';
  let smallFrames = false;
  /** Първото зареждане е минало и вече може да се сменя големина. */
  let ready = false;
  let refitTimer = 0;
  const isSmall = () => scene.clientWidth < 520;
  const thickness = () => getComputedStyle(svg).getPropertyValue('--m').trim() || '1';

  /** Скицата като картинка, за да стои над сглобяващите се части. */
  const rasterise = async () => {
    const key = `${canvas.width}×${canvas.height}×${thickness()}`;
    if (key === sketchKey) return;
    sketchKey = key;
    const copy = svg.cloneNode(true) as SVGSVGElement;
    copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    copy.setAttribute('width', String(canvas.width));
    copy.setAttribute('height', String(canvas.height));
    copy.setAttribute('style', `fill:none;stroke:${getComputedStyle(svg).stroke};stroke-linecap:round`);
    copy.querySelectorAll('path').forEach((path) => {
      const w = Number(path.style.getPropertyValue('--w') || 1) * Number(thickness());
      path.removeAttribute('style');
      path.setAttribute('stroke-width', String(w));
    });
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }));
    try {
      const image = await loadImage(url);
      if (key === sketchKey) { lines = image; dirty = true; schedule(); }
    } catch {
      if (key === sketchKey) sketchKey = ''; // при следваща промяна на размера опитваме пак
    } finally { URL.revokeObjectURL(url); }
  };

  /** След завъртане или разширяване: скицата в новата големина, по-едри снимка и кадри, ако вече трябват. */
  const refit = async () => {
    if (!ready || calm.matches) return;
    if (smallFrames && !isSmall()) {
      smallFrames = false;
      loadFrames(false);
      photo = await loadImage(root.dataset.snimka!).catch(() => photo);
      dirty = true;
      schedule();
    }
    await rasterise();
  };
  /** Докато прозорецът се влачи, размерът се мени на всеки кадър. Изчакваме да спре. */
  const refitSoon = () => {
    clearTimeout(refitTimer);
    refitTimer = window.setTimeout(refit, 150);
  };

  const loadFrames = async (small: boolean) => {
    smallFrames = small;
    const dir = small ? 'm' : 'd';
    const src = (i: number) => `/hero/${dir}/${String(i).padStart(3, '0')}.webp?v=${root.dataset.versiya}`;
    const all = Array.from({ length: count }, (_, i) => i);
    // Първо опорни кадри през осем, за да работи скролът веднага, после останалите
    const coarse = all.filter((i) => i % 8 === 0 || i === count - 1);
    const rest = all.filter((i) => !coarse.includes(i));
    const batches = [coarse];
    for (let i = 0; i < rest.length; i += 6) batches.push(rest.slice(i, i + 6));
    for (const batch of batches) {
      await Promise.allSettled(batch.map(async (i) => {
        const image = await loadImage(src(i));
        if (small === smallFrames) frames[i] = image;
      }).map((job) => job.finally(arrive)));
      dirty = true;
      schedule();
    }
  };

  // Кадрите, снимката, картата, шрифтовете и самата страница
  const parts = count + 4;
  let arrived = 0;
  const arrive = () => { report?.(++arrived / parts); };

  const load = async () => {
    if (requested || calm.matches) return;
    requested = true;
    const small = isSmall();
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const [picture, mapImage] = await Promise.all([
      loadImage((small ? root.dataset.snimkaMalka : root.dataset.snimka)!).finally(arrive),
      loadImage(`/hero/karta.png?v=${root.dataset.versiya}`).finally(arrive),
    ]);
    const map = readMap(mapImage);
    await breathe();
    startMask = new Mask(map.start, map, SOFT_START);
    endMask = new Mask(map.end, map, SOFT_END);
    photo = picture;
    dirty = true;
    schedule();
    // При пестене на данни снимката се появява част по част и без кадрите
    if (connection?.saveData) { report?.(1); return; }
    await breathe();
    await rasterise();
    await loadFrames(small);
    ready = true;
    await refit(); // ако екранът се е завъртял междувременно
  };

  const start = () => {
    if (calm.matches) return;
    root.toggleAttribute('data-aktiven', true);
    jump();
    const begin = () => load().catch(() => {
      // Снимката не дойде: остава скицата, а при следващ скрол опитваме пак
      requested = false;
      report?.(1);
    });
    if (report) {
      document.fonts.ready.finally(arrive);
      if (document.readyState === 'complete') arrive();
      else addEventListener('load', arrive, { once: true });
      begin();
    } else if (document.readyState === 'complete') begin();
    else addEventListener('load', begin, { once: true });
  };

  addEventListener('scroll', () => {
    if (calm.matches) return;
    readScroll();
    schedule();
    if (!photo && !requested && document.readyState === 'complete') load().catch(() => { requested = false; });
  }, { passive: true });
  new ResizeObserver(() => { if (!calm.matches) jump(); }).observe(root);
  calm.addEventListener('change', () => {
    if (calm.matches) {
      root.removeAttribute('data-aktiven');
      details.forEach((path) => path.style.removeProperty('stroke-dashoffset'));
      out.clearRect(0, 0, canvas.width, canvas.height);
      scene.removeAttribute('style');
      scene.style.setProperty('--ar', aspect);
    } else start();
  });
  start();
}
