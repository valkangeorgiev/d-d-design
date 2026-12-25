/**
 * Снимка, която не се е заредила заради прекъсната връзка, иначе остава празна до презареждане на страницата.
 * Опитваме отново след малко, а после и когато интернетът се върне.
 */
const WAIT_MS = [1000, 3000, 8000, 20_000];
const failed = new Map<HTMLImageElement, number>();

/** Присвояването на същия адрес кара браузъра да избере и изтегли снимката отначало, и при <picture>. */
const reload = (img: HTMLImageElement) => { img.src = img.src; };

function retry(img: HTMLImageElement) {
  const tries = failed.get(img) ?? 0;
  failed.set(img, tries + 1);
  const wait = WAIT_MS[tries];
  if (wait !== undefined) setTimeout(() => { if (failed.has(img)) reload(img); }, wait);
}

// Събитията на снимките не изплуват, затова се хващат на слизане
document.addEventListener('error', ({ target }) => { if (target instanceof HTMLImageElement) retry(target); }, true);
document.addEventListener('load', ({ target }) => { if (target instanceof HTMLImageElement) failed.delete(target); }, true);
addEventListener('online', () => {
  for (const img of failed.keys()) { failed.set(img, 0); reload(img); }
});
// Паднали, преди този скрипт да тръгне
for (const img of document.images) if (img.complete && img.currentSrc && img.naturalWidth === 0) retry(img);
