import { EVENTS } from '@/lib/sabitiya';
import { track } from './otchitane';
import './snimki';
import './risuvane';
import './prehodi';
import './sglobyavane';
import './mozayka';
import './tekstove';

// Кликове по телефона и имейла
document.addEventListener('click', (e) => {
  const link = (e.target as Element).closest<HTMLElement>('[data-sabitie]');
  const key = link?.dataset.sabitie;
  if (key === 'phone' || key === 'email') track(EVENTS[key], { stranitsa: location.pathname });
});

// Меню на телефон
const menu = document.querySelector<HTMLDialogElement>('#menyu');
document.querySelector('[data-otvori-menyu]')?.addEventListener('click', () => menu?.showModal());
menu?.addEventListener('click', (e) => {
  const el = e.target as Element;
  // Клик встрани също се отчита като клик по прозореца, затова гледаме мястото
  const beside = el === menu && e.clientX < menu.getBoundingClientRect().left;
  if (beside || el.closest('a, [data-zatvori-menyu]')) menu.close();
});

// Падащото „Мебели“ на компютър: отваря се и с мишка отгоре, затваря се с Esc, с клик встрани и при излизане
const drop = document.querySelector<HTMLDetailsElement>('.padashto');
if (drop) {
  let closing = 0;
  const show = (open: boolean) => { clearTimeout(closing); drop.open = open; };
  drop.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(true); });
  drop.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') closing = window.setTimeout(show, 250, false); });
  // Мишката вече го е отворила: кликът да не го затвори под нея. С пръст и клавиатура браузърът сам го отваря и затваря
  const summary = drop.querySelector('summary')!;
  summary.addEventListener('click', (e) => { if ((e as PointerEvent).pointerType === 'mouse') { e.preventDefault(); show(true); } });
  document.addEventListener('click', (e) => { if (!drop.contains(e.target as Node)) show(false); });
  drop.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !drop.open) return;
    show(false);
    summary.focus();
  });
  drop.addEventListener('focusout', (e) => { if (e.relatedTarget && !drop.contains(e.relatedTarget as Node)) show(false); });
}

// Рисунките се дорисуват веднъж, когато се покажат. Тези до ролетката ги пуска тя (nachalo/Zashto.astro)
const drawn = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('narisuvana');
    drawn.unobserve(entry.target);
  }
}, { rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll('[data-risuva]:not([data-risuva="ruletka"])').forEach((el) => drawn.observe(el));

