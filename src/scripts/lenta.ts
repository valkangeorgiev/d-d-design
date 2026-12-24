/** Лентите с проекти и отзиви (Lenta.astro): стрелки, влачене с мишка и линията, която показва докъде сте. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

for (const root of document.querySelectorAll<HTMLElement>('[data-lenta]')) {
  const row = root.querySelector<HTMLElement>('[data-lenta-red]')!;
  const items = [...row.children] as HTMLElement[];
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-posoka]')];
  const step = () => (items.length > 1 ? items[1]!.offsetLeft - items[0]!.offsetLeft : row.clientWidth);
  const max = () => row.scrollWidth - row.clientWidth;
  const go = (left: number) => row.scrollTo({ left: Math.min(max(), Math.max(0, left)), behavior: calm ? 'instant' : 'smooth' });

  // Браузърът не зарежда предварително снимки, скрити настрани. Зареждаме няколко напред, за да не влизат празни
  let near = false;
  const load = () => {
    if (!near) return;
    const last = Math.ceil((row.scrollLeft + row.clientWidth) / step()) + 3;
    for (const li of items.slice(0, last)) for (const img of li.querySelectorAll<HTMLImageElement>('img[loading="lazy"]')) img.loading = 'eager';
  };
  new IntersectionObserver((entries, seen) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    near = true;
    seen.disconnect();
    load();
  }, { rootMargin: '600px 0px' }).observe(root);

  let raf = 0;
  const update = () => {
    raf = 0;
    const x = row.scrollLeft, end = max();
    root.style.setProperty('--do', `${(Math.min(1, (x + row.clientWidth) / row.scrollWidth) * 100).toFixed(1)}%`);
    for (const b of buttons) b.setAttribute('aria-disabled', String(b.dataset.posoka === '1' ? x >= end - 2 : x <= 2));
    load();
  };
  const queue = () => { raf ||= requestAnimationFrame(update); };
  row.addEventListener('scroll', queue, { passive: true });
  new ResizeObserver(queue).observe(row);
  update();

  // Стрелката мести с толкова проекта, колкото се виждат цели
  for (const b of buttons) b.addEventListener('click', () => {
    if (b.getAttribute('aria-disabled') === 'true') return;
    const by = step();
    const whole = Math.max(1, Math.floor((row.clientWidth - 2 * parseFloat(getComputedStyle(row).paddingLeft)) / by + 0.15));
    go((Math.round(row.scrollLeft / by) + Number(b.dataset.posoka) * whole) * by);
  });

  // С клавиатура проектът на фокус трябва да се вижда целият
  row.addEventListener('focusin', (e) => {
    const link = e.target as HTMLElement;
    const li = link.closest('li');
    if (!li || !link.matches(':focus-visible')) return;
    const { left, right } = li.getBoundingClientRect();
    const box = row.getBoundingClientRect();
    if (left < box.left || right > box.right) go(items.indexOf(li) * step());
  });

  // Влачене с мишка. С пръст и с тъчпад браузърът си плъзга сам
  let from: { x: number; left: number; id: number } | undefined;
  let moved = false;
  let speed = 0, lastX = 0, lastT = 0;
  row.addEventListener('dragstart', (e) => e.preventDefault());
  row.addEventListener('pointerdown', (e) => {
    moved = false;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    from = { x: e.clientX, left: row.scrollLeft, id: e.pointerId };
    speed = 0; lastX = e.clientX; lastT = e.timeStamp;
  });
  row.addEventListener('pointermove', (e) => {
    if (!from) return;
    const dx = e.clientX - from.x;
    if (!moved) {
      if (Math.abs(dx) < 6) return;
      moved = true;
      row.setPointerCapture(from.id);
      row.dataset.vlachi = '';
    }
    speed = (e.clientX - lastX) / Math.max(1, e.timeStamp - lastT);
    lastX = e.clientX; lastT = e.timeStamp;
    row.scrollLeft = from.left - dx;
  });
  const drop = (e: PointerEvent) => {
    if (!from) return;
    from = undefined;
    if (!moved) return;
    const by = step();
    const throwBy = e.timeStamp - lastT > 80 ? 0 : speed * 260;
    go(Math.round((row.scrollLeft - throwBy) / by) * by);
    // Прилепването се връща, когато лентата спре: иначе браузърът скача веднага
    const settle = () => { clearTimeout(late); row.removeEventListener('scrollend', settle); if (!from) delete row.dataset.vlachi; };
    const late = window.setTimeout(settle, 900);
    row.addEventListener('scrollend', settle);
  };
  row.addEventListener('pointerup', drop);
  row.addEventListener('pointercancel', drop);
  // Влаченето не отваря проекта под мишката
  row.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
}

export {};
