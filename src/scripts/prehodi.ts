/**
 * Преминаване от секция в секция. Тъмната секция влиза като лист с наклонен ръб, който се изправя
 * при скрол, а по ръба ѝ се тегли линия. Между светлите секции молив изтегля размерната линия.
 */
interface Edge { el: HTMLElement; kind: 'gore' | 'dolu' | 'cherta'; now: number; tilt: 1 | -1; line?: SVGLineElement; pencil: SVGSVGElement }

const NS = 'http://www.w3.org/2000/svg';
const clamp = (v: number) => Math.min(1, Math.max(0, v));

function makePencil(): SVGSVGElement {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 30 30');
  svg.setAttribute('class', 'moliv');
  svg.setAttribute('aria-hidden', 'true');
  // Върхът е долу вляво, точно върху линията
  svg.innerHTML = '<path d="M1 29L4 20L23 1L29 7L10 26Z M4 20L10 26 M19 5L25 11"/>';
  return svg;
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const edges: Edge[] = [];
  const add = (el: HTMLElement, kind: Edge['kind']) => {
    const edge: Edge = { el, kind, now: -1, tilt: edges.length % 2 ? 1 : -1, pencil: makePencil() };
    if (kind === 'gore') {
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'rab');
      svg.setAttribute('aria-hidden', 'true');
      edge.line = svg.appendChild(document.createElementNS(NS, 'line'));
      edge.line.setAttribute('pathLength', '1');
      el.append(svg);
      edge.pencil.classList.add('otdolu');
    }
    if (kind !== 'dolu') el.append(edge.pencil);
    edges.push(edge);
  };

  for (const el of document.querySelectorAll<HTMLElement>('main > .tamno')) {
    if (el.previousElementSibling) add(el, 'gore');
    // Под последната тъмна секция е тъмният край на страницата, там ръб няма
    if (el.nextElementSibling?.matches('section:not(.tamno)')) add(el, 'dolu');
  }
  for (const el of document.querySelectorAll<HTMLElement>('.cherta')) {
    if (getComputedStyle(el, '::before').display !== 'none') add(el, 'cherta');
  }

  const drop = () => Math.min(innerWidth * 0.075, 110);
  const shape = new Map<HTMLElement, { gore: string; dolu: string }>();

  function paint(edge: Edge) {
    const { el, kind, now: p, tilt, line, pencil } = edge;
    // Моливът идва в началото и се вдига, щом свърши
    pencil.style.opacity = String(Math.min(clamp(p / 0.08), clamp((1 - p) / 0.12)));
    pencil.style.display = p > 0 && p < 1 ? 'block' : 'none';
    if (kind === 'cherta') {
      el.style.setProperty('--izteglena', p.toFixed(4));
      return;
    }
    const d = (1 - p) ** 1.5 * drop();
    const [left, right] = tilt > 0 ? [d, 0] : [0, d];
    const parts = shape.get(el) ?? { gore: '0 0, 100% 0', dolu: '100% 100%, 0 100%' };
    if (kind === 'gore') parts.gore = `0 ${left.toFixed(1)}px, 100% ${right.toFixed(1)}px`;
    else parts.dolu = `100% calc(100% - ${right.toFixed(1)}px), 0 calc(100% - ${left.toFixed(1)}px)`;
    shape.set(el, parts);
    const flat = edges.every((e) => e.el !== el || e.kind === 'cherta' || e.now === 1);
    el.style.clipPath = flat ? '' : `polygon(${parts.gore}, ${parts.dolu})`;
    if (!line) return;
    const gap = 14;
    line.setAttribute('x1', '0');
    line.setAttribute('x2', '100%');
    line.setAttribute('y1', String(left + gap));
    line.setAttribute('y2', String(right + gap));
    line.style.strokeDasharray = `${p.toFixed(4)} 1.1`;
    line.style.opacity = String(p > 0 ? clamp((1 - p) / 0.15) : 0);
    pencil.style.left = `min(${(p * 100).toFixed(2)}%, 100% - 1.9rem)`;
    pencil.style.top = `${(left + (right - left) * p + gap).toFixed(1)}px`;
  }

  let queued = false;
  let last = 0;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(step); } };
  function step(time: number) {
    queued = false;
    const dt = time - last > 100 ? 16 : time - last;
    last = time;
    const h = innerHeight;
    const end = scrollY + h >= document.documentElement.scrollHeight - 2;
    // 0, когато ръбът влиза отдолу; 1, когато е малко под средата на екрана
    const goals = edges.map(({ el, kind }) => {
      const box = el.getBoundingClientRect();
      return end ? 1 : clamp((h - (kind === 'dolu' ? box.bottom : box.top)) / (h * 0.42));
    });
    edges.forEach((edge, i) => {
      const goal = goals[i]!;
      if (goal === edge.now) return;
      const next = edge.now < 0 ? goal : edge.now + (goal - edge.now) * (1 - Math.exp(-dt / 90));
      edge.now = Math.abs(goal - next) < 0.002 ? goal : next;
      paint(edge);
      if (edge.now !== goal) queue();
    });
  }
  queue();
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { for (const e of edges) if (e.now >= 0) paint(e); queue(); });
}

export {};
