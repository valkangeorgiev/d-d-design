// Листът, върху който се чертаят стаята и кухнята за началния екран: линии от ръка и четириъгълници в перспектива.
import { handLine } from './hand.mjs';

export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
/** Рамка във вратичката: еднакъв кант от всички страни */
export const inset = ([a, b, c, d], fx, fy) => {
  const at = (u, v) => lerp(lerp(a, b, u), lerp(d, c, u), v);
  return [at(fx, fy), at(1 - fx, fy), at(1 - fx, 1 - fy), at(fx, 1 - fy)];
};
/** Парче от фасада между две отвесни линии; горният и долният ръб вървят по перспективата */
export const slice = ([a, b, c, d], t0, t1) => [lerp(a, b, t0), lerp(a, b, t1), lerp(d, c, t1), lerp(d, c, t0)];

/** P превръща точка от снимката в точка от чертежа. Всяка функция добавя линиите си в подадения списък. */
export function sheet(P) {
  const push = (list, d, w, o) => list.push(`<path pathLength="1" d="${d}"${w ? ` stroke-width="${w}"` : ''}${o ? ` opacity="${o}"` : ''}/>`);
  /** Всяка отсечка се тегли отделно, за да останат ъглите остри. */
  const hand = (pts, opts) => pts.slice(1).map((q, i) => handLine([P(pts[i]), P(q)], opts)).join('');
  const L = (list, pts, w = 2, opts) => push(list, hand(pts, { over: 4, amp: 1, step: 110, ...opts }), w);
  const thin = (list, pts, w = 1.3, o = 0.6, opts) => push(list, hand(pts, { over: 1, amp: 0.7, step: 110, ...opts }), w, o);
  const sides = (p) => p.map((q, i) => handLine([P(q), P(p[(i + 1) % p.length])], { over: 2, amp: 0.7, step: 130 })).join('');
  const loop = (list, p, w = 1.7, o) => push(list, sides(p), w, o);
  return { push, L, thin, loop };
}
