/** Чертежите се изчертават и сглобяват, докато страницата минава през тях, и се разглобяват обратно при скрол нагоре. */
import { doorPath, type Vrata } from '@/lib/vrata';

type Point = [number, number];
interface Part { el: SVGGElement; paths: SVGPathElement[]; drawn: number; from: Point; span: Point; after: Point; door?: Vrata }
interface Drawing { svg: SVGSVGElement; hod: HTMLElement | null; holder: HTMLElement | null; end: number; parts: Part[]; now: number; visible: boolean }

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - (1 - t) ** 3;
/** След сглобяването (1) чекмеджетата и вратата се отварят до END. */
const END = 1.5;

function place({ parts }: Drawing, p: number) {
  for (const part of parts) {
    const { el, from, span, after, door } = part;
    const t = clamp((p - span[0]) / (span[1] - span[0]));
    // Частта се изчертава встрани и докато се довършва, тръгва към мястото си
    const moves = from[0] !== 0 || from[1] !== 0;
    const drawn = moves ? clamp(t / 0.6) : t;
    const away = 1 - ease(clamp((t - 0.4) / 0.6));
    const open = ease(clamp((p - 1.05) / (END - 1.05)));
    el.setAttribute('transform', `translate(${(from[0] * away + after[0] * open).toFixed(2)} ${(from[1] * away + after[1] * open).toFixed(2)})`);
    if (door) part.paths[0]!.setAttribute('d', doorPath(door, open));
    if (drawn === part.drawn) continue;
    part.drawn = drawn;
    el.style.visibility = drawn > 0 ? 'visible' : 'hidden';
    // Недовършената част е прозрачна, готовата закрива това зад нея
    el.style.fillOpacity = String(clamp((drawn - 0.7) / 0.3));
    for (const path of part.paths) path.style.strokeDasharray = drawn < 1 ? `${drawn.toFixed(3)} 1.1` : 'none';
  }
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const drawings: Drawing[] = [...document.querySelectorAll<SVGSVGElement>('[data-chertezh]')].map((svg) => ({
    svg, hod: svg.closest<HTMLElement>('[data-hod]'), holder: svg.closest<HTMLElement>('[data-hod] > *'), end: END, now: 0, visible: false,
    parts: [...svg.querySelectorAll<SVGGElement>('[data-chast]')].map((el) => {
      const [from, span, after, door] = JSON.parse(el.dataset.chast!) as [Point, Point, Point, Vrata?];
      return { el, paths: [...el.querySelectorAll('path')], drawn: -1, from, span, after, door };
    }),
  }));

  let queued = false;
  let last = 0;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(step); } };
  function step(time: number) {
    queued = false;
    // Ограничено, за да няма скок след пауза, но и да не изостава при бавни кадри
    const dt = Math.min(time - last, 60);
    last = time;
    const h = innerHeight;
    // Първо се чете, после се пише, за да не се преизчислява страницата по няколко пъти
    const goals = drawings.map((d) => {
      if (!d.visible) return null;
      // Закаченият чертеж следва стъпките до него, а не собственото си място
      if (d.hod && getComputedStyle(d.holder!).position === 'sticky') {
        // Чертеж с повече етапи от сглобяване и отваряне казва сам докъде стига (data-hod="2.6") и върви само по стъпките:
        // на телефон самият той стои над тях и иначе щеше да избързва
        const own = Number(d.hod.dataset.hod);
        const steps = (own ? d.hod.lastElementChild! : d.hod).getBoundingClientRect();
        d.end = own || END;
        return Math.min(d.end, Math.max(0.12, ((h * 0.62 - steps.top) / (steps.height * 0.92)) * d.end));
      }
      const box = d.svg.getBoundingClientRect();
      // Чертеж от първия екран се рисува сам при отваряне, без да чака скрол
      if (box.top + scrollY + box.height / 2 < h) return END;
      // 0, когато средата влиза отдолу; 1, когато е малко под средата на екрана
      return Math.min(END, Math.max(0, (h * 0.98 - (box.top + box.height / 2)) / (h * 0.46)));
    });
    drawings.forEach((d, i) => {
      const goal = goals[i];
      if (goal === null || goal === d.now) return;
      // Догонва скрола плавно, но цялото сглобяване трае поне около 3 секунди, за да се види
      const max = dt * 0.00045 * (d.end / END);
      const next = d.now + Math.min(max, Math.max(-max, (goal - d.now) * (1 - Math.exp(-dt / 110))));
      d.now = Math.abs(goal - next) < 0.002 ? goal : next;
      place(d, d.now);
      if (d.now !== goal) queue();
    });
  }
  const seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      drawings.find((d) => d.svg === target)!.visible = isIntersecting;
      // Снимката, в която чертежът преминава, се тегли чак когато той наближи екрана
      if (isIntersecting) for (const photo of target.querySelectorAll<SVGImageElement>('image[data-href]')) {
        photo.setAttribute('href', photo.dataset.href!);
        photo.removeAttribute('data-href');
      }
    }
    queue();
  }, { rootMargin: '15% 0px' });
  for (const d of drawings) { place(d, 0); d.svg.dataset.gotov = ''; seen.observe(d.svg); }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
}

export {};
