/**
 * Текстовете се появяват плавно, когато стигнете до тях: заглавията отляво надясно, като изписани,
 * останалото с леко издигане. Скрива се само това, което още е под екрана, затова нищо не премигва,
 * а без скрипт всичко си е видимо.
 */
// Мострите не чакат: празно квадратче изглежда като липсваща снимка. Цената до чертежа (.masa) също трябва да е там веднага
const TEXT = 'main :is(h2, h3, p, dt, dd, figcaption, blockquote, .ime, .prigotvi li)';
const SKIP = 'form, dialog, details, .mostri, .izbori, .masa, .pravna, [role="status"], .vizualno-skrito, [data-hero], [data-nad]';

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const all = [...document.querySelectorAll<HTMLElement>(TEXT)].filter((el) => !el.closest(SKIP) && !el.parentElement!.closest(TEXT))
    // В карта цялата площ е връзка, която излиза извън заглавието. Изписва се само думата, иначе изрязването спира и натискането
    .map((el) => el.querySelector<HTMLElement>(':scope > a > span') ?? el);
  const h = innerHeight;
  const below = all.map((el) => el.getBoundingClientRect().top > h);
  const waiting = new Set(all.filter((_, i) => below[i]));

  const show = (el: HTMLElement, delay = 0) => {
    if (!waiting.delete(el)) return;
    seen.unobserve(el);
    el.style.setProperty('--sled', `${delay}ms`);
    el.classList.add('poyava');
    // Класовете се махат накрая, за да не пречат на собствените преходи на елемента
    setTimeout(() => { el.classList.remove('chaka', 'poyava'); el.style.removeProperty('--sled'); }, delay + 1200);
  };
  const seen = new IntersectionObserver((entries) => {
    // Съседните текстове идват един след друг, но никой не чака дълго
    entries.filter((e) => e.isIntersecting).forEach((e, i) => show(e.target as HTMLElement, Math.min(i, 5) * 80));
  }, { rootMargin: '0px 0px -10% 0px' });

  for (const el of waiting) { el.classList.add('chaka'); seen.observe(el); }
  // При много бърз скрол браузърът може да прескочи текст: щом спре, показваме всичко подминато
  let idle = 0;
  addEventListener('scroll', () => {
    clearTimeout(idle);
    idle = window.setTimeout(() => {
      const passed = [...waiting].filter((el) => { const { top, height } = el.getBoundingClientRect(); return height > 0 && top < innerHeight * 0.9; });
      for (const el of passed) show(el);
    }, 150);
  }, { passive: true });
  // С клавиатура и при печат текстът трябва да е там веднага
  document.addEventListener('focusin', (e) => { for (const el of waiting) if (el.contains(e.target as Node) || el.closest('a') === e.target) show(el); });
  addEventListener('beforeprint', () => { for (const el of waiting) { waiting.delete(el); el.classList.remove('chaka'); } });
}

export {};
