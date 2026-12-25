import { doorPath, type Vrata } from './vrata';

/** Помощни функции за чертежите в изометрия. Ползват ги готовите чертежи и скицата, която посетителят прави сам. */
export type P3 = [number, number, number];
export interface Chast {
  /** Стени отзад напред; всяка е запълнена с фона, за да закрива зад себе си */
  steni: string[];
  linii?: string;
  vrata?: Vrata;
  /** Откъде идва частта и къде отива накрая (в единици на чертежа) */
  ot: [number, number];
  posle?: [number, number];
  /** В кой отрязък от скрола се движи, от 0 до 1 */
  kade: [number, number];
}
export interface Chertezh { viewBox: string; chasti: Chast[] }

const C = Math.cos(Math.PI / 6);
export const n = (v: number) => v.toFixed(1);
/** x върви надясно и надолу, y наляво и надолу, z нагоре. Лицето на мебелта гледа по y. */
export const iso = ([x, y, z]: P3): [number, number] => [(x - y) * C, (x + y) / 2 - z];
export const path = (pts: P3[], close = true) => pts.map((p, i) => `${i ? 'L' : 'M'}${iso(p).map(n).join(' ')}`).join('') + (close ? 'Z' : '');

export function box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): string[] {
  return [
    path([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]),
    path([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]),
    path([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]),
  ];
}
/** Отворена отгоре кутия: тялото на чекмедже. */
export function tray(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): string[] {
  const t = 2;
  return [
    ...box(x0, x1, y0, y1, z0, z1),
    path([[x0 + t, y0 + t, z1], [x1 - t, y0 + t, z1], [x1 - t, y1 - t, z1], [x0 + t, y1 - t, z1]]),
  ];
}
export const handle = (x0: number, x1: number, y: number, z: number) => path([[x0, y, z], [x1, y, z]], false);
export const move = (dx: number, dy: number, dz: number): [number, number] => iso([dx, dy, dz]);

export function frame(chasti: Chast[], pad = 6): string {
  let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { steni, linii = '', vrata } of chasti) {
    for (const [, x, y] of (steni.join('') + linii + (vrata ? doorPath(vrata, 1) : '')).matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) {
      a = Math.min(a, +x); b = Math.min(b, +y); c = Math.max(c, +x); d = Math.max(d, +y);
    }
  }
  return [a - pad, b - pad, c - a + 2 * pad, d - b + 2 * pad].map(n).join(' ');
}

/** Размерна линия в изометрия, с чертички в краищата */
export const size = (a: P3, b: P3) => {
  const tick = ([x, y, z]: P3) => { const [u, v] = iso([x, y, z]); return `M${n(u - 3)} ${n(v + 4)}L${n(u + 3)} ${n(v - 4)}`; };
  return path([a, b], false) + tick(a) + tick(b);
};
