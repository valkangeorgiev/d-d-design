/**
 * Началният екран: чертеж, който се дорисува, и молив, който го оцветява, докато стане истинската стая.
 *
 * Кога моливът минава през всяка точка идва от /hero/moliv-ot-kuhnyata.webp (прави я `npm run hero`):
 * 0–254 = моментът, 255 = никога, там остава хартията.
 */
const TIMING = {
  /** част от скрола, в която се дорисуват детайлите на чертежа */
  drawEnd: 0.26,
  paintStart: 0.14,
  paintEnd: 0.88,
};
/** Колко бързо се наситва един щрих (част от оцветяването). */
const SOFT = 0.045;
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

interface PencilMap { times: Uint8Array; width: number; height: number }

function readMap(img: HTMLImageElement): PencilMap {
  const { naturalWidth: width, naturalHeight: height } = img;
  const ctx = context(width, height, true);
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, width, height);
  const times = new Uint8Array(width * height);
  for (let i = 0; i < times.length; i++) times[i] = data[i * 4];
  return { times, width, height };
}

function context(width: number, height: number, readback = false): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', { willReadFrequently: readback })!;
}

/** Маска: къде моливът вече е минал при време t. */
class Mask {
  readonly ctx: CanvasRenderingContext2D;
  private readonly pixels: ImageData;
  constructor(private readonly map: PencilMap) {
    this.ctx = context(map.width, map.height);
    this.pixels = this.ctx.createImageData(map.width, map.height);
  }
  update(t: number): HTMLCanvasElement {
    const { data } = this.pixels;
    const { times } = this.map;
    const lookup = new Uint8ClampedArray(256);
    for (let v = 0; v < 255; v++) lookup[v] = 255 * smooth(clamp01((t * (1 + SOFT) - v / 255) / SOFT));
    for (let i = 0; i < times.length; i++) data[i * 4 + 3] = lookup[times[i]];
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

  const aspect = scene.style.getPropertyValue('--ar');
  let photo: HTMLImageElement | undefined;
  let lines: HTMLImageElement | undefined;
  let mask: Mask | undefined;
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
    // Над 1400 px разликата не се вижда, а рисуването се бави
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

  /** Снимката се вижда само там, където моливът е минал; линиите на чертежа остават отгоре и накрая избледняват. */
  const drawPaint = (t: number) => {
    const { width: w, height: h } = canvas;
    out.clearRect(0, 0, w, h);
    if (t <= 0 || !photo || !mask) return;
    layer.globalCompositeOperation = 'source-over';
    layer.clearRect(0, 0, w, h);
    layer.drawImage(photo, 0, 0, w, h);
    const ink = 1 - smooth(clamp01((t - 0.86) / 0.14));
    if (lines && ink > 0) {
      layer.globalAlpha = 0.7 * ink;
      layer.drawImage(lines, 0, 0, w, h);
      layer.globalAlpha = 1;
    }
    layer.globalCompositeOperation = 'destination-in';
    layer.drawImage(mask.update(t), 0, 0, w, h);
    out.drawImage(layer.canvas, 0, 0);
  };

  const drawDetails = (p: number) => {
    const at = (p / TIMING.drawEnd) * (details.length + 14);
    details.forEach((path, i) => { path.style.strokeDashoffset = String(1.05 * (1 - clamp01((at - i) / 14))); });
  };

  const render = (p: number) => {
    drawDetails(p);
    const t = clamp01((p - TIMING.paintStart) / (TIMING.paintEnd - TIMING.paintStart));
    drawPaint(t);
    // Подканата за скролване изчезва, щом човек тръгне
    root.style.setProperty('--podkana', String(1 - clamp01((p - 0.02) / 0.05)));
    root.style.setProperty('--razmer', String(1 - clamp01((p - 0.78) / 0.05)));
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
  let smallPhoto = false;
  /** Първото зареждане е минало и вече може да се сменя големина. */
  let ready = false;
  let refitTimer = 0;
  const isSmall = () => scene.clientWidth < 520;
  const thickness = () => getComputedStyle(svg).getPropertyValue('--m').trim() || '1';

  /** Чертежът като картинка, за да стои върху оцветеното. */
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

  /** След завъртане или разширяване: скицата в новата големина, по-едра снимка, ако вече трябва. */
  const refit = async () => {
    if (!ready || calm.matches) return;
    if (smallPhoto && !isSmall()) {
      smallPhoto = false;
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

  // Снимката, картата, шрифтовете и самата страница
  const parts = 4;
  let arrived = 0;
  const arrive = () => { report?.(++arrived / parts); };

  const load = async () => {
    if (requested || calm.matches) return;
    requested = true;
    smallPhoto = isSmall();
    const [picture, mapImage] = await Promise.all([
      loadImage((smallPhoto ? root.dataset.snimkaMalka : root.dataset.snimka)!).finally(arrive),
      loadImage(root.dataset.karta!).finally(arrive),
    ]);
    await breathe();
    mask = new Mask(readMap(mapImage));
    photo = picture;
    dirty = true;
    schedule();
    await breathe();
    await rasterise();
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
      root.removeAttribute('style');
      scene.removeAttribute('style');
      scene.style.setProperty('--ar', aspect);
    } else start();
  });
  start();
}
