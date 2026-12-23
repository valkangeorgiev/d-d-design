/** Молив контури около бутони и снимки. */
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
      svg.append(path);
      el.append(svg);
    }
    svg.firstElementChild!.setAttribute('d', outline(box.inlineSize, box.blockSize, seeds.get(el)!));
  }
});
const seeds = new Map<Element, number>();
const framed = document.querySelectorAll<HTMLElement>('.buton, [data-ramka]');
framed.forEach((el, i) => { seeds.set(el, i + 1); sizes.observe(el, { box: 'border-box' }); });

// --- Бутон, който още не се вижда, се появява като контур и после се запълва ---
if (!still) {
  const fill = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.removeAttribute('data-skitsiran');
      fill.unobserve(target);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll<HTMLElement>('main .buton').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.dataset.skitsiran = '';
    fill.observe(el);
  });
}

export {};
