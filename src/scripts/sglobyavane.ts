/** Чертежите се сглобяват, докато страницата минава през тях, и се разглобяват обратно при скрол нагоре. */
import { doorPath, type Vrata } from '@/lib/vrata';

type Point = [number, number];
interface Part { el: SVGGElement; from: Point; span: Point; after: Point; door?: Vrata }
interface Drawing { svg: SVGSVGElement; parts: Part[]; now: number; visible: boolean }

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - (1 - t) ** 3;
/** След сглобяването (1) чекмеджетата и вратата се отварят до END. */
const END = 1.5;

function place({ parts }: Drawing, p: number) {
  for (const { el, from, span, after, door } of parts) {
    const t = clamp((p - span[0]) / (span[1] - span[0]));
    const away = 1 - ease(t);
    const open = ease(clamp((p - 1.05) / (END - 1.05)));
    el.setAttribute('transform', `translate(${(from[0] * away + after[0] * open).toFixed(2)} ${(from[1] * away + after[1] * open).toFixed(2)})`);
    if (door) el.firstElementChild!.setAttribute('d', doorPath(door, open));
    el.style.opacity = String(0.3 + 0.7 * clamp(t * 1.6));
    // Част без преместване е линия от план: тя се изчертава
    if (!from[0] && !from[1]) {
      el.style.opacity = t > 0 ? '1' : '0';
      (el.firstElementChild as SVGElement).style.strokeDasharray = `${t} 1.1`;
    }
  }
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const drawings: Drawing[] = [...document.querySelectorAll<SVGSVGElement>('[data-chertezh]')].map((svg) => ({
    svg, now: 0, visible: false,
    parts: [...svg.querySelectorAll<SVGGElement>('[data-chast]')].map((el) => {
      const [from, span, after, door] = JSON.parse(el.dataset.chast!) as [Point, Point, Point, Vrata?];
      return { el, from, span, after, door };
    }),
  }));

  let queued = false;
  let last = 0;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(step); } };
  function step(time: number) {
    queued = false;
    // След пауза се тръгва от един кадър, за да няма скок
    const dt = time - last > 100 ? 16 : time - last;
    last = time;
    const h = innerHeight;
    // Първо се чете, после се пише, за да не се преизчислява страницата по няколко пъти
    const goals = drawings.map((d) => {
      if (!d.visible) return null;
      const box = d.svg.getBoundingClientRect();
      // 0, когато средата влиза отдолу; 1, когато е малко под средата на екрана
      return Math.min(END, Math.max(0, (h * 0.98 - (box.top + box.height / 2)) / (h * 0.46)));
    });
    drawings.forEach((d, i) => {
      const goal = goals[i];
      if (goal === null || goal === d.now) return;
      // Догонва скрола плавно, но цялото сглобяване трае поне около 2 секунди, за да се види
      const max = dt * 0.0008;
      const next = d.now + Math.min(max, Math.max(-max, (goal - d.now) * (1 - Math.exp(-dt / 110))));
      d.now = Math.abs(goal - next) < 0.002 ? goal : next;
      place(d, d.now);
      if (d.now !== goal) queue();
    });
  }
  const seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) drawings.find((d) => d.svg === target)!.visible = isIntersecting;
    queue();
  }, { rootMargin: '15% 0px' });
  for (const d of drawings) { place(d, 0); d.svg.dataset.gotov = ''; seen.observe(d.svg); }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
}

export {};
