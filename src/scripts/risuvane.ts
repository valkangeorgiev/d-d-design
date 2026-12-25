/** Молив контури около снимки и бутони. */
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SVG = 'http://www.w3.org/2000/svg';

// --- Контури: четири линии, които се разминават в ъглите като при чертеж на ръка ---
const OVER = 5;
/** Малко отклонение, различно за всеки контур, но винаги едно и също за него. */
const wobble = (seed: number, n: number) => ((Math.sin(seed * 12.9 + n * 78.2) * 43758.5) % 1) * 1.6;

function outline(w: number, h: number, seed: number): string {
  const j = (n: number) => wobble(seed, n);
  const line = (x1: number, y1: number, x2: number, y2: number, n: number) => {
    const mx = (x1 + x2) / 2 + j(n), my = (y1 + y2) / 2 + j(n + 1);
    return `M${(x1 + j(n + 2)).toFixed(1)} ${(y1 + j(n + 3)).toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${(x2 + j(n + 4)).toFixed(1)} ${(y2 + j(n + 5)).toFixed(1)}`;
  };
  return line(-OVER, 0, w + OVER, 0, 0) + line(w, -OVER, w, h + OVER, 6) + line(w + OVER, h, -OVER, h, 12) + line(0, h + OVER, 0, -OVER, 18);
}

/** Бутон: една линия със заоблени ъгли, която накрая минава малко покрай началото си. */
function buttonOutline(w: number, h: number, seed: number): string {
  const j = (n: number) => wobble(seed, n) * 0.8;
  const p = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const r = 10, start = w * 0.12;
  return `M${p(start, 0.6 + j(0))}Q${p(w / 2, j(1) - 0.6)} ${p(w - r, j(2))}Q${p(w + j(3), 0)} ${p(w + j(4), r)}`
    + `Q${p(w + j(5) + 0.5, h / 2)} ${p(w + j(6), h - r)}Q${p(w, h + j(7))} ${p(w - r, h + j(8))}`
    + `Q${p(w / 2, h + j(9) + 0.6)} ${p(r, h + j(10))}Q${p(j(11), h)} ${p(j(12), h - r)}`
    + `Q${p(j(13) - 0.5, h / 2)} ${p(j(14), r)}Q${p(j(15), 1)} ${p(r + 1, -0.8)}Q${p(start, -2)} ${p(start + 16, -2.6)}`;
}

const sizes = new ResizeObserver((entries) => {
  for (const { target, borderBoxSize: [box] } of entries) {
    if (!box.inlineSize) continue;
    const el = target as HTMLElement;
    let svg = el.querySelector<SVGSVGElement>(':scope > .kontur');
    if (!svg) {
      svg = document.createElementNS(SVG, 'svg');
      svg.classList.add('kontur');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(SVG, 'path');
      path.setAttribute('pathLength', '1');
      svg.append(path);
      el.append(svg);
    }
    const draw = el.hasAttribute('data-ramka') ? outline : buttonOutline;
    svg.firstElementChild!.setAttribute('d', draw(box.inlineSize, box.blockSize, seeds.get(el)!));
  }
});
const seeds = new Map<Element, number>();
const framed = document.querySelectorAll<HTMLElement>('.buton, .fayl-buton, [data-ramka]');
framed.forEach((el, i) => { seeds.set(el, i + 1); sizes.observe(el, { box: 'border-box' }); });

// --- Бутон, който още не се вижда, чака неначертан ---
if (!still) {
  const drawing = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.removeAttribute('data-skitsiran');
      drawing.unobserve(target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll<HTMLElement>('main .buton').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.dataset.skitsiran = '';
    drawing.observe(el);
  });
}

export {};
