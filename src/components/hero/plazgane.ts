/**
 * На телефон в кадъра се побира половината стая. Докато човек скролва, кадърът минава от кухнята
 * през ТВ секцията до гардероба, заедно с молива. На широк екран стаята се вижда цяла и няма какво да се плъзга.
 */
/** В тази част от скрола кадърът се движи; преди и след нея стои на място. */
const SPAN = [0.24, 0.82] as const;

export function startPan(root: HTMLElement): void {
  const scene = root.querySelector<HTMLElement>('[data-stsena]')!;
  const pin = root.firstElementChild as HTMLElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Излишната ширина се мери само при промяна на размера, а не на всеки кадър
  let extra = 0;
  const measure = () => { extra = scene.offsetWidth - scene.parentElement!.offsetWidth; };
  let shown = -1;
  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(step); } };
  function step() {
    queued = false;
    const box = root.getBoundingClientRect();
    if (box.bottom < 0) return;
    const travel = Math.max(1, box.height - pin.offsetHeight);
    const p = (parseFloat(getComputedStyle(pin).top) - box.top) / travel;
    const t = Math.min(1, Math.max(0, (p - SPAN[0]) / (SPAN[1] - SPAN[0])));
    const goal = t * t * (3 - 2 * t);
    // Догонва скрола със същото темпо като молива в hero.ts
    const next = shown < 0 || Math.abs(goal - shown) < 0.001 ? goal : shown + (goal - shown) * 0.18;
    scene.style.translate = `${(-extra * next).toFixed(1)}px`;
    shown = next;
    if (shown !== goal) queue();
  }
  addEventListener('scroll', queue, { passive: true });
  // Листът сменя размера си и след като шрифтовете се заредят, не само при завъртане на телефона
  const sizes = new ResizeObserver(() => { measure(); queue(); });
  sizes.observe(scene);
  sizes.observe(scene.parentElement!);
  measure();
  step();
}
