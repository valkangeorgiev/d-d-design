import { EVENTS } from '@/lib/sabitiya';
import { track } from './otchitane';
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

// Падащо меню на компютър: затваря се с Esc и с клик встрани
const drop = document.querySelector<HTMLDetailsElement>('.padashto');
if (drop) {
  document.addEventListener('click', (e) => { if (!drop.contains(e.target as Node)) drop.open = false; });
  drop.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !drop.open) return;
    drop.open = false;
    drop.querySelector('summary')?.focus();
  });
  drop.addEventListener('focusout', (e) => { if (e.relatedTarget && !drop.contains(e.relatedTarget as Node)) drop.open = false; });
}

// Рисунките се дорисуват веднъж, когато се покажат
const drawn = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('narisuvana');
    drawn.unobserve(entry.target);
  }
}, { rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll('[data-risuva]').forEach((el) => drawn.observe(el));

// Долната лента отстъпва, докато формулярът е на екрана
const bar = document.querySelector<HTMLElement>('[data-lenta]');
const form = document.querySelector('[data-forma]');
if (bar && form) {
  new IntersectionObserver(([entry]) => bar.toggleAttribute('data-skrita', entry.isIntersecting), { rootMargin: '0px 0px -25% 0px' }).observe(form);
}
