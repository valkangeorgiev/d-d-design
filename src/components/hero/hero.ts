import { clamp01, colourIn, context, loadImage, Mask, rasterise as toImage } from '@/lib/ozhivyavane';

/** Началният екран: чертеж, който се дорисува, и молив, който го оцветява, докато мебелите станат истински. */
const TIMING = {
  /** част от скрола, в която се дорисуват детайлите на чертежа */
  drawEnd: 0.26,
  paintStart: 0.14,
  paintEnd: 0.88,
};
/** Каква част от оставащото разстояние минава за 1/60 секунда. */
const FOLLOW = 0.18;

/** Пуска браузъра да обработи скрол и докосване между тежките стъпки. */
const breathe = () => new Promise((done) => setTimeout(done));

/** Сцените са две: цялата стая и кухнята за изправен телефон. CSS показва само едната. */
export const shownScene = (root: HTMLElement): HTMLElement => {
  const scenes = [...root.querySelectorAll<HTMLElement>('[data-stsena]')];
  return scenes.find((scene) => scene.clientWidth > 0) ?? scenes[0]!;
};

/** report получава каква част от началния екран е дошла (0–1); има го само докато върви зареждането. */
export function startHero(root: HTMLElement, report?: (part: number) => void): void {
  const partsOf = (scene: HTMLElement) => {
    const canvas = scene.querySelector<HTMLCanvasElement>('[data-platno]')!;
    return { scene, svg: scene.querySelector<SVGSVGElement>('[data-skitsa]')!, canvas, out: canvas.getContext('2d')!, details: [...scene.querySelectorAll<SVGPathElement>('[data-detayli] path')] };
  };
  let { scene, svg, canvas, out, details } = partsOf(shownScene(root));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // Без платно няма анимация: страницата показва скицата и готовата снимка
  if (!out) { document.documentElement.classList.remove('js', 'zarezhda'); return; }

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
    }
    // Отделно: при връщане към предишната сцена платното ѝ е с верния размер, а листът е от другата
    if (layer.canvas.width !== w || layer.canvas.height !== h) layer = context(w, h);
    dirty = true;
  };

  const readScroll = () => { target = clamp01((scrollY - top) / travel); };

  const drawPaint = (t: number) => {
    if (t <= 0 || !photo || !mask) out.clearRect(0, 0, canvas.width, canvas.height);
    else colourIn(out, layer, t, { photo, mask, lines });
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
  const jump = () => { changeScene(); measure(); readScroll(); shown = target; dirty = true; schedule(); refitSoon(); };

  /** Телефонът се е завъртял: показва се другата сцена, със своя чертеж, снимка и карта. */
  const changeScene = () => {
    const next = shownScene(root);
    if (next === scene) return;
    ({ scene, svg, canvas, out, details } = partsOf(next));
    photo = lines = mask = undefined;
    sketchKey = '';
    ready = requested = false;
    if (document.readyState === 'complete') begin();
  };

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
    copy.setAttribute('width', String(canvas.width));
    copy.setAttribute('height', String(canvas.height));
    copy.setAttribute('style', `fill:none;stroke:${getComputedStyle(svg).stroke};stroke-linecap:round`);
    copy.querySelectorAll('path').forEach((path) => {
      const w = Number(path.style.getPropertyValue('--w') || 1) * Number(thickness());
      path.removeAttribute('style');
      path.setAttribute('stroke-width', String(w));
    });
    try {
      const image = await toImage(copy);
      if (key === sketchKey) { lines = image; dirty = true; schedule(); }
    } catch {
      if (key === sketchKey) sketchKey = ''; // при следваща промяна на размера опитваме пак
    }
  };

  /** След завъртане или разширяване: скицата в новата големина, по-едра снимка, ако вече трябва. */
  const refit = async () => {
    if (!ready || calm.matches) return;
    if (smallPhoto && !isSmall()) {
      smallPhoto = false;
      const mine = scene;
      const larger = await loadImage(scene.dataset.snimka!).catch(() => photo);
      if (mine !== scene) return;
      photo = larger;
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
    const mine = scene;
    smallPhoto = isSmall();
    const [picture, mapImage] = await Promise.all([
      loadImage((smallPhoto ? scene.dataset.snimkaMalka : scene.dataset.snimka)!).finally(arrive),
      loadImage(scene.dataset.karta!).finally(arrive),
    ]);
    await breathe();
    if (mine !== scene) return;
    mask = new Mask(mapImage);
    photo = picture;
    dirty = true;
    schedule();
    await breathe();
    await rasterise();
    if (mine !== scene) return;
    ready = true;
    await refit(); // ако екранът се е завъртял междувременно
  };

  const begin = () => {
    const mine = scene;
    load().catch(() => {
      // Снимката не дойде: остава скицата, а при следващ скрол опитваме пак
      if (mine === scene) requested = false;
      report?.(1);
    });
  };
  const start = () => {
    if (calm.matches) return;
    root.toggleAttribute('data-aktiven', true);
    jump();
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
    if (!photo && !requested && document.readyState === 'complete') begin();
  }, { passive: true });
  new ResizeObserver(() => { if (!calm.matches) jump(); }).observe(root);
  calm.addEventListener('change', () => {
    if (calm.matches) {
      root.removeAttribute('data-aktiven');
      details.forEach((path) => path.style.removeProperty('stroke-dashoffset'));
      out.clearRect(0, 0, canvas.width, canvas.height);
      root.removeAttribute('style');
    } else start();
  });
  start();
}
