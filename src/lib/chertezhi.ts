import { doorPath, type Vrata } from './vrata';

/** Чертежи на мебели в изометрия, разделени на части, които се сглобяват при скрол. */
type P3 = [number, number, number];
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
const n = (v: number) => v.toFixed(1);
/** x върви надясно и надолу, y наляво и надолу, z нагоре. Лицето на мебелта гледа по y. */
const iso = ([x, y, z]: P3): [number, number] => [(x - y) * C, (x + y) / 2 - z];
const path = (pts: P3[], close = true) => pts.map((p, i) => `${i ? 'L' : 'M'}${iso(p).map(n).join(' ')}`).join('') + (close ? 'Z' : '');

function box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): string[] {
  return [
    path([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]),
    path([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]),
    path([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]),
  ];
}
/** Отворена отгоре кутия: тялото на чекмедже. */
function tray(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): string[] {
  const t = 2;
  return [
    ...box(x0, x1, y0, y1, z0, z1),
    path([[x0 + t, y0 + t, z1], [x1 - t, y0 + t, z1], [x1 - t, y1 - t, z1], [x0 + t, y1 - t, z1]]),
  ];
}
const handle = (x0: number, x1: number, y: number, z: number) => path([[x0, y, z], [x1, y, z]], false);
const move = (dx: number, dy: number, dz: number): [number, number] => iso([dx, dy, dz]);

function frame(chasti: Chast[], pad = 6): string {
  let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { steni, linii = '', vrata } of chasti) {
    for (const [, x, y] of (steni.join('') + linii + (vrata ? doorPath(vrata, 1) : '')).matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) {
      a = Math.min(a, +x); b = Math.min(b, +y); c = Math.max(c, +x); d = Math.max(d, +y);
    }
  }
  return [a - pad, b - pad, c - a + 2 * pad, d - b + 2 * pad].map(n).join(' ');
}

function garderob(): Chertezh {
  const [W, D, H] = [120, 46, 150];
  const shelf = (z: number, k: number): Chast => ({ steni: box(2, 58, 2, D - 4, z, z + 2), ot: move(0, 70 + k * 12, 0), kade: [0.3 + k * 0.05, 0.68 + k * 0.05] });
  const rail = path([[61, 22, 128], [W - 2, 22, 128]], false);
  const hanger = (x: number) => path([[x, 22, 128], [x, 22, 122], [x, 8, 114], [x, 36, 114], [x, 22, 122]], false);
  const chasti: Chast[] = [
    { steni: box(0, W, 0, 2, 0, H), ot: move(0, -60, 0), kade: [0, 0.35] },
    { steni: box(0, W, 0, D, 0, 3), ot: move(0, 0, -34), kade: [0.04, 0.4] },
    { steni: box(0, 2, 0, D, 0, H), ot: move(-54, 0, 0), kade: [0.08, 0.46] },
    shelf(34, 0), shelf(64, 1), shelf(94, 2), shelf(122, 3),
    { steni: box(58, 60, 2, D - 3, 3, H), ot: move(0, 0, 60), kade: [0.2, 0.56] },
    { steni: [...tray(62, W - 4, 4, D - 4, 4, 20)], ot: move(0, 80, 0), posle: move(0, 26, 0), kade: [0.45, 0.8] },
    { steni: [], linii: rail + hanger(74) + hanger(84) + hanger(97) + hanger(106), ot: move(0, 0, 44), kade: [0.5, 0.85] },
    { steni: box(W - 2, W, 0, D, 0, H), ot: move(58, 0, 0), kade: [0.3, 0.7] },
    { steni: box(-1, W + 1, -1, D + 1, H, H + 4), ot: move(0, 0, 46), kade: [0.6, 0.94] },
    { steni: [], vrata: [0, 60, 1, D, 2, H - 1, 105], ot: move(-86, 0, 0), kade: [0.66, 1] },
  ];
  return { viewBox: frame(chasti), chasti };
}

function kuhnya(): Chertezh {
  const D = 56;
  const base = (x: number, w: number, k: number, lines: string): Chast => ({ steni: box(x, x + w, 0, D, 0, 72), linii: lines, ot: move(30 + k * 26, 66, 0), kade: [0.08 + k * 0.08, 0.46 + k * 0.08] });
  const upper = (x: number, w: number, k: number): Chast => ({ steni: box(x, x + w, 0, 32, 118, 164), linii: path([[x + w / 2, 32, 118], [x + w / 2, 32, 164]], false), ot: move(0, 0, 50 + k * 14), kade: [0.4 + k * 0.08, 0.76 + k * 0.08] });
  const y = D;
  const rows = (x: number, w: number) => path([[x, y, 24], [x + w, y, 24]], false) + path([[x, y, 48], [x + w, y, 48]], false) + handle(x + w / 2 - 9, x + w / 2 + 9, y, 67) + handle(x + w / 2 - 9, x + w / 2 + 9, y, 43) + handle(x + w / 2 - 9, x + w / 2 + 9, y, 19);
  const oven = (x: number) => path([[x + 5, y, 14], [x + 55, y, 14], [x + 55, y, 52], [x + 5, y, 52]]) + handle(x + 9, x + 51, y, 58);
  const top = 76;
  const chasti: Chast[] = [
    { steni: box(0, 56, 0, D, 0, 164), linii: path([[0, y, 60], [56, y, 60]], false) + path([[50, y, 66], [50, y, 96]], false) + path([[50, y, 30], [50, y, 54]], false), ot: move(-70, 0, 0), kade: [0, 0.4] },
    upper(56, 60, 0), upper(116, 60, 1), upper(176, 60, 2),
    base(56, 60, 0, rows(56, 60)), base(116, 60, 1, oven(116)), base(176, 60, 2, path([[206, y, 0], [206, y, 72]], false) + path([[201, y, 40], [201, y, 60]], false) + path([[211, y, 40], [211, y, 60]], false)),
    { steni: [...box(56, 238, 0, D + 3, 72, top), path([[122, 12, top], [170, 12, top], [170, 46, top], [122, 46, top]]), path([[188, 14, top], [226, 14, top], [226, 44, top], [188, 44, top]])], linii: path([[207, 9, top], [207, 9, top + 20], [207, 24, top + 20], [207, 24, top + 15]], false), ot: move(0, 0, 40), kade: [0.6, 1] },
  ];
  return { viewBox: frame(chasti), chasti };
}

/** Линия, която не се мести, а се изчертава. */
const line = (d: string, a: number, b: number): Chast => ({ steni: [], linii: d, ot: [0, 0], kade: [a, b] });
const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`;
/** Размерна линия в изометрия, с чертички в краищата */
const size = (a: P3, b: P3) => {
  const tick = ([x, y, z]: P3) => { const [u, v] = iso([x, y, z]); return `M${n(u - 3)} ${n(v + 4)}L${n(u + 3)} ${n(v - 4)}`; };
  return path([a, b], false) + tick(a) + tick(b);
};

/** Шкаф, на който вратичките се отварят, а чекмеджетата отвътре излизат. */
function vratichki(): Chertezh {
  const [W, D, H] = [120, 56, 78];
  const drawer = (z0: number, z1: number, from: number, open: number, k: number): Chast => ({ steni: tray(7, W - 7, 4, D - 4, z0, z1), linii: handle(W / 2 - 14, W / 2 + 14, D - 4, z1 - 5), ot: move(0, from, 0), posle: move(0, open, 0), kade: [k, k + 0.36] });
  const chasti: Chast[] = [
    { steni: box(0, W, 0, 2, 0, H), ot: move(0, -56, 0), kade: [0, 0.4] },
    { steni: box(0, W, 0, D, 0, 3), ot: move(0, 0, -30), kade: [0.05, 0.42] },
    { steni: box(0, 2, 0, D, 0, H), ot: move(-50, 0, 0), kade: [0.08, 0.5] },
    drawer(6, 24, 74, 40, 0.32),
    drawer(42, 58, 92, 22, 0.4),
    { steni: box(W - 2, W, 0, D, 0, H), ot: move(54, 0, 0), kade: [0.14, 0.55] },
    { steni: box(-2, W + 2, -1, D + 4, H, H + 4), ot: move(0, 0, 26), kade: [0.5, 0.9] },
    { steni: [], vrata: [0, W / 2, 1, D, 1, H - 2, 112], ot: move(-46, 40, 0), kade: [0.6, 1] },
    { steni: [], vrata: [W, W / 2, -1, D, 1, H - 2, 168], ot: move(46, 40, 0), kade: [0.6, 1] },
  ];
  return { viewBox: frame(chasti), chasti };
}

/** Празна стена, която се замерва, и шкафовете, които идват по мярката. */
function zamervane(): Chertezh {
  const [W, D, H] = [210, 110, 150];
  const unit = (x: number, w: number, z0: number, z1: number, d: number, linii: string, ot: [number, number], a: number): Chast => ({ steni: box(x, x + w, 0, d, z0, z1), linii, ot, kade: [a, a + 0.26] });
  const doors = (x: number, w: number, y: number, z0: number, z1: number) => path([[x + w / 2, y, z0], [x + w / 2, y, z1]], false);
  const chasti: Chast[] = [
    line(path([[0, D, 0], [0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0]], false), 0, 0.26),
    line(path([[0, D, 0], [0, D, H], [0, 0, H], [W, 0, H], [W, 0, 0]], false) + path([[0, 0, 0], [0, 0, H]], false), 0.06, 0.34),
    line(size([0, 0, H + 14], [W, 0, H + 14]), 0.28, 0.46),
    line(size([W + 16, 0, 0], [W + 16, 0, H]), 0.34, 0.52),
    unit(2, 52, 0, 140, 52, path([[2, 52, 58], [54, 52, 58]], false) + path([[48, 52, 64], [48, 52, 88]], false), move(0, 90, 0), 0.46),
    unit(54, 76, 100, 138, 30, doors(54, 76, 30, 100, 138), move(0, 0, 60), 0.54),
    unit(130, 76, 100, 138, 30, doors(130, 76, 30, 100, 138), move(0, 0, 74), 0.6),
    unit(54, 76, 0, 62, 52, path([[54, 52, 22], [130, 52, 22]], false) + path([[54, 52, 42], [130, 52, 42]], false) + handle(80, 104, 52, 56) + handle(80, 104, 52, 36) + handle(80, 104, 52, 16), move(20, 80, 0), 0.56),
    unit(130, 76, 0, 62, 52, doors(130, 76, 52, 0, 62), move(60, 80, 0), 0.64),
    { steni: box(54, 208, 0, 55, 62, 66), ot: move(0, 0, 34), kade: [0.74, 1] },
  ];
  return { viewBox: frame(chasti), chasti };
}

/** Плочи с различна повърхност: дърво, камък, мозайка и чист цвят. */
function mostri(): Chertezh {
  const [W, H, T] = [62, 104, 5];
  const wave = (u: number, k: number): [number, number][] => Array.from({ length: 13 }, (_, i) => [u + Math.sin(i * 0.75 + k) * 2.4, 4 + i * 8]);
  const wood = [9, 17, 27, 35, 46, 54].map((u, k) => wave(u, k * 0.7));
  const stone: [number, number][][] = [[[0, 78], [14, 70], [22, 74], [38, 56], [62, 50]], [[22, 74], [30, 90], [44, 104]], [[38, 56], [34, 38], [46, 20], [44, 0]], [[0, 30], [16, 34], [34, 38]]];
  const chips: [number, number][][] = [[12, 14], [30, 9], [49, 18], [20, 32], [40, 36], [55, 44], [9, 50], [28, 54], [46, 62], [15, 72], [34, 78], [54, 82], [24, 94], [44, 96]].map(([u, v], i) => [[u - 2, v], [u + (i % 3), v + 3], [u + 3, v - (i % 2)], [u - 2, v]]);
  const surface = [[], chips, stone, wood];
  const chasti: Chast[] = [3, 2, 1, 0].map((i, k) => {
    const [x, y] = [i * 44, -i * 24];
    const draw = surface[3 - i === 0 ? 0 : 3 - i] as [number, number][][];
    return { steni: box(x, x + W, y, y + T, 0, H), linii: draw.map((l) => path(l.map(([u, v]): P3 => [x + u, y + T, v]), false)).join('') || undefined, ot: move(70 - k * 16, 0, k % 2 ? 46 : -30), posle: move(0, 0, i === 1 ? 16 : i === 2 ? 6 : 0), kade: [k * 0.16, 0.5 + k * 0.16] } satisfies Chast;
  });
  return { viewBox: frame(chasti), chasti };
}

/** Легло с нощни шкафчета и мерките около него. */
function leglo(): Chertezh {
  const [W, L] = [112, 132];
  const stand = (x: number, from: [number, number], a: number): Chast => ({ steni: box(x, x + 34, 0, 28, 0, 30), linii: path([[x, 28, 15], [x + 34, 28, 15]], false) + handle(x + 12, x + 22, 28, 24) + handle(x + 12, x + 22, 28, 9), ot: from, kade: [a, a + 0.36] });
  const pillow = (x: number, a: number): Chast => ({ steni: box(x, x + 42, 9, 30, 38, 45), ot: move(0, 0, 50), kade: [a, a + 0.28] });
  const chasti: Chast[] = [
    { steni: box(-44, W + 44, -4, 0, 0, 76), linii: [-20, 4, 28, 56, 84, 108, 132].map((x) => path([[x, 0, 0], [x, 0, 76]], false)).join(''), ot: move(0, -56, 0), kade: [0, 0.4] },
    stand(-40, move(-56, 0, 0), 0.14),
    { steni: box(2, W - 2, 0, L, 4, 22), linii: path([[W / 2, L, 4], [W / 2, L, 22]], false) + handle(W / 4 - 8, W / 4 + 8, L, 16) + handle((3 * W) / 4 - 8, (3 * W) / 4 + 8, L, 16), ot: move(0, 80, 0), kade: [0.12, 0.52] },
    { steni: box(4, W - 4, 2, L - 2, 22, 38), ot: move(0, 0, 60), kade: [0.3, 0.66] },
    pillow(9, 0.52), pillow(W - 51, 0.58),
    { steni: box(2, W - 2, 48, L, 26, 41), linii: path([[2, 60, 41], [W - 2, 60, 41]], false), ot: move(0, 50, 20), kade: [0.6, 0.92] },
    stand(W + 6, move(60, 0, 0), 0.2),
    line(size([2, L + 22, 0], [W - 2, L + 22, 0]), 0.78, 0.94),
    line(size([W + 50, 0, 0], [W + 50, L, 0]), 0.84, 1),
  ];
  return { viewBox: frame(chasti), chasti };
}

/** Антре: шкаф, пейка с чекмеджета за обувки и закачалки. */
function antre(): Chertezh {
  const W = 104;
  const hook = (x: number) => path([[x, 3, 122], [x, 9, 118], [x, 9, 122]], false);
  const coat = path([[66, 9, 118], [56, 9, 112], [51, 9, 78], [57, 9, 78], [59, 9, 98], [59, 9, 66], [75, 9, 66], [75, 9, 98], [77, 9, 78], [83, 9, 78], [77, 9, 112], [66, 9, 118]]);
  const shoes = (x: number, open: number, a: number): Chast => ({ steni: tray(x, x + 50, 4, 38, 4, 28), linii: handle(x + 17, x + 33, 38, 22), ot: move(0, 70, 0), posle: move(0, open, 0), kade: [a, a + 0.32] });
  const chasti: Chast[] = [
    { steni: box(0, W, 0, 3, 0, 160), linii: [13, 26, 39, 52, 65, 78, 91].map((x) => path([[x, 3, 40], [x, 3, 160]], false)).join(''), ot: move(0, -56, 0), kade: [0, 0.4] },
    { steni: box(-52, 0, 0, 42, 0, 166), linii: path([[-52, 42, 40], [0, 42, 40]], false) + path([[-6, 42, 80], [-6, 42, 104]], false), ot: move(-66, 0, 0), kade: [0.08, 0.48] },
    { steni: box(0, W, 3, 40, 0, 3), ot: move(0, 0, -30), kade: [0.16, 0.5] },
    shoes(1, 0, 0.3), shoes(53, 22, 0.36),
    { steni: box(W - 2, W, 3, 40, 0, 34), ot: move(50, 0, 0), kade: [0.24, 0.6] },
    { steni: box(0, W, 3, 42, 34, 39), ot: move(0, 0, 44), kade: [0.46, 0.78] },
    { steni: box(0, W, 3, 26, 136, 140), ot: move(0, 0, 50), kade: [0.5, 0.82] },
    { steni: [], linii: hook(20) + hook(43) + hook(66) + hook(89), ot: move(0, 30, 0), kade: [0.6, 0.86] },
    { steni: [coat], ot: move(34, 30, 0), kade: [0.7, 1] },
  ];
  return { viewBox: frame(chasti), chasti };
}

/** ТВ секция: летви, телевизор, окачени шкафове. */
function tv(): Chertezh {
  const [W, D] = [170, 38];
  const slats = Array.from({ length: 16 }, (_, i) => path([[10 + i * 10, 4, 34], [10 + i * 10, 4, 128]], false)).join('');
  const low = (x: number, open: number, a: number): Chast => ({ steni: box(x, x + W / 3, 0, D, 8, 30), linii: handle(x + 18, x + 38, D, 26), ot: move(0, 74, 0), posle: move(0, open, 0), kade: [a, a + 0.34] });
  const chasti: Chast[] = [
    { steni: box(0, W, 0, 4, 34, 128), linii: slats, ot: move(0, -56, 0), kade: [0, 0.4] },
    { steni: box(-46, 0, 0, D, 8, 148), linii: path([[-6, D, 70], [-6, D, 94]], false), ot: move(-60, 0, 0), kade: [0.1, 0.5] },
    { steni: box(0, W, 0, 24, 134, 148), linii: path([[W / 2, 24, 134], [W / 2, 24, 148]], false), ot: move(0, 0, 54), kade: [0.24, 0.6] },
    low(0, 0, 0.3), low(W / 3, 0, 0.36), low((2 * W) / 3, 0, 0.42),
    { steni: [...box(38, 140, 4, 8, 54, 112), path([[42, 8, 58], [136, 8, 58], [136, 8, 108], [42, 8, 108]])], ot: move(30, 60, 20), kade: [0.6, 1] },
  ];
  return { viewBox: frame(chasti), chasti };
}

/** Засечки в краищата на размерна линия, гледана отпред или отгоре. */
const mark = (...pts: [number, number][]) => pts.map(([x, y]) => `M${x - 4} ${y + 5}L${x + 4} ${y - 5}`).join('');
const item = (steni: string[], ot: [number, number], a: number, linii?: string): Chast => ({ steni, linii, ot, kade: [a, a + 0.34] });

/** Гардероб отпред: висока част за дългите дрехи, две нива за късите, чекмеджета и рафт най-горе. */
function garderobOtpred(): Chertezh {
  const hang = (x: number, y: number, h: number, w: number) => `M${x} ${y}L${x} ${y + 6}M${x - w} ${y + 13}L${x} ${y + 6}L${x + w} ${y + 13}L${x + w + 2} ${y + h}L${x - w - 2} ${y + h}Z`;
  const drawer = (y: number, a: number) => item([rect(104, y, 92, 22)], [0, 60], a, `M140 ${y + 7}L160 ${y + 7}`);
  const chasti: Chast[] = [
    line(rect(0, 0, 300, 240) + 'M100 0L100 240M200 0L200 240M0 40L300 40', 0, 0.34),
    line('M0 -16L300 -16' + mark([0, -16], [300, -16]) + 'M-18 0L-18 240' + mark([-18, 0], [-18, 240]), 0.2, 0.46),
    line('M4 52L96 52M204 52L296 52M204 146L296 146', 0.28, 0.5),
    line(hang(24, 52, 150, 11) + hang(50, 52, 164, 11) + hang(76, 52, 138, 11), 0.36, 0.66),
    line([222, 246, 271].map((x) => hang(x, 52, 68, 9)).join('') + [228, 260].map((x) => hang(x, 146, 72, 10)).join(''), 0.46, 0.76),
    item([rect(104, 74, 92, 4)], [0, -50], 0.44), item([rect(104, 108, 92, 4)], [0, -60], 0.5),
    drawer(160, 0.54), drawer(186, 0.59), drawer(212, 0.64),
    item([rect(112, 58, 34, 8), rect(114, 66, 32, 8), rect(156, 92, 30, 8), rect(154, 100, 34, 8)], [40, 0], 0.62),
    item([rect(14, 14, 44, 26), rect(222, 18, 54, 22)], [0, -50], 0.66, 'M30 24L42 24M242 27L256 27'),
  ];
  return { viewBox: '-28 -28 340 278', chasti };
}

/** Стаята отгоре: бюро под прозореца, радиатор и легло с мярката на матрака. */
function staya(): Chertezh {
  const chasti: Chast[] = [
    line('M210 220L0 220L0 0L300 0L300 220L260 220', 0, 0.32),
    line('M210 227L-7 227L-7 -7L307 -7L307 227L260 227L260 220M210 227L210 220', 0.06, 0.38),
    line('M170 -7L170 0M280 -7L280 0M170 -3.5L280 -3.5M170 -22L280 -22' + mark([170, -22], [280, -22]), 0.3, 0.5),
    line('M260 220L260 170C232 170 210 192 210 220', 0.38, 0.58),
    item([rect(178, 2, 94, 8)], [0, -40], 0.4, [190, 202, 214, 226, 238, 250, 262].map((x) => `M${x} 2L${x} 10`).join('')),
    item([rect(156, 14, 140, 36)], [60, -30], 0.46, 'M168 22L196 22L196 42L168 42ZM256 14L256 50'),
    item([rect(208, 56, 30, 28), rect(210, 80, 26, 7)], [30, 60], 0.56),
    item([rect(0, 66, 118, 96)], [-70, 0], 0.44, 'M8 66L8 162'),
    item([rect(14, 74, 24, 34), rect(14, 120, 24, 34)], [-60, 0], 0.56),
    item([rect(48, 66, 70, 96)], [50, 30], 0.6, 'M58 66L58 162'),
    item([rect(0, 34, 26, 26)], [-50, -30], 0.5), item([rect(0, 168, 26, 26)], [-50, 30], 0.54),
    line('M8 206L118 206' + mark([8, 206], [118, 206]) + 'M134 66L134 162' + mark([134, 66], [134, 162]), 0.78, 1),
  ];
  return { viewBox: '-18 -36 336 274', chasti };
}

/** Коридорът отгоре: вратите се отварят, а шкафът и пейката стоят там, където не ги удрят. */
function koridor(): Chertezh {
  const shoe = (x: number) => `M${x} 26C${x} 19 ${x + 8} 19 ${x + 8} 26L${x + 7} 42C${x + 6} 46 ${x + 2} 46 ${x + 1} 42Z`;
  const chasti: Chast[] = [
    line('M0 24L0 0L320 0L320 150L250 150M190 150L0 150L0 84', 0, 0.32),
    line('M0 24L-7 24L-7 -7L327 -7L327 157L250 157L250 150M190 150L190 157L-7 157L-7 84L0 84', 0.06, 0.4),
    line('M0 84L60 84C60 51 33 24 0 24', 0.34, 0.58),
    line('M250 150L250 90C217 90 190 117 190 150', 0.42, 0.66),
    item([rect(236, 0, 84, 48)], [60, -30], 0.44, 'M278 0L278 48M272 40L272 44M284 40L284 44'),
    item([rect(96, 0, 136, 34)], [0, -60], 0.52, 'M164 0L164 34'),
    line([110, 121, 140, 151, 180, 191].map(shoe).join(''), 0.68, 0.88),
    item([rect(70, 144, 44, 6)], [0, 40], 0.6, 'M92 144L92 150'),
    line('M96 -22L320 -22' + mark([96, -22], [320, -22]) + 'M340 0L340 150' + mark([340, 0], [340, 150]), 0.74, 1),
  ];
  return { viewBox: '-18 -36 372 206', chasti };
}

/** Стената за телевизора отпред: екранът с диагонала, кабелите зад него, рафтове и шкафове. */
function stena(): Chertezh {
  const low = (x: number, a: number) => item([rect(x, 176, 80, 34)], [0, 60], a, `M${x + 30} 183L${x + 50} 183`);
  const chasti: Chast[] = [
    line('M-24 226L344 226M0 0L0 210M320 0L320 210M0 0L320 0', 0, 0.32),
    line('M0 -16L320 -16' + mark([0, -16], [320, -16]), 0.22, 0.42),
    line([12, 24, 36, 48, 216, 228].map((x) => `M${x} 0L${x} 176`).join(''), 0.24, 0.5),
    low(0, 0.36), low(80, 0.41), low(160, 0.46), low(240, 0.51),
    item([rect(244, 0, 76, 176)], [70, 0], 0.4, 'M244 44L320 44M244 88L320 88M244 132L320 132'),
    item([rect(60, 44, 146, 86), rect(64, 48, 138, 78)], [0, -60], 0.5),
    line('M70 120L196 54' + mark([70, 120], [196, 54]), 0.72, 0.88),
    line('M133 130L133 158L152 158L152 176M146 150L158 150L158 164L146 164ZM150 157L150.500 157M154 157L154.500 157', 0.66, 0.9),
    item([rect(254, 14, 6, 30), rect(262, 18, 7, 26), rect(271, 12, 6, 32)], [40, -30], 0.6),
    line('M288 88L284 70L302 70L298 88ZM293 70C293 60 286 56 282 54M293 70C293 58 300 54 305 54', 0.72, 0.94),
    line('M262 132L262 118C262 108 280 108 280 118L280 132Z', 0.78, 1),
  ];
  return { viewBox: '-28 -30 376 262', chasti };
}

/** Кухня в ъгъла: два реда шкафове, общ плот и висока колона с фурна. С остров, когато има такъв. */
function uglova(ostrov: boolean): Chertezh {
  const [D, W, L] = [56, 204, ostrov ? 150 : 176];
  const mid = (D + L) / 2;
  /** Чекмеджета по двете лица: x0..x1 на задната стена или y0..y1 на лявата */
  const back = (x0: number, x1: number, a: number, linii: string): Chast => ({ steni: box(x0, x1, 0, D, 0, 72), linii, ot: move(20, 74, 0), kade: [a, a + 0.36] });
  const side = (y0: number, y1: number, a: number): Chast => ({ steni: box(0, D, y0, y1, 0, 72), linii: [24, 48].map((z) => path([[D, y0, z], [D, y1, z]], false)).join('') + [18, 42, 66].map((z) => path([[D, (y0 + y1) / 2 - 8, z], [D, (y0 + y1) / 2 + 8, z]], false)).join(''), ot: move(74, 20, 0), kade: [a, a + 0.36] });
  const upBack = (x0: number, x1: number, a: number): Chast => ({ steni: box(x0, x1, 0, 32, 118, 164), linii: path([[(x0 + x1) / 2, 32, 118], [(x0 + x1) / 2, 32, 164]], false), ot: move(0, 0, 54), kade: [a, a + 0.34] });
  const upSide = (y0: number, y1: number, a: number): Chast => ({ steni: box(0, 32, y0, y1, 118, 164), linii: path([[32, (y0 + y1) / 2, 118], [32, (y0 + y1) / 2, 164]], false), ot: move(0, 0, 66), kade: [a, a + 0.34] });
  const E = D + 3;
  const chasti: Chast[] = [
    back(D, 130, 0, path([[93, D, 0], [93, D, 72]], false) + path([[88, D, 42], [88, D, 62]], false) + path([[98, D, 42], [98, D, 62]], false)),
    back(130, W, 0.06, [24, 48].map((z) => path([[130, D, z], [W, D, z]], false) + handle(158, 176, D, z - 6)).join('') + handle(158, 176, D, 66)),
    side(D, mid, 0.12), side(mid, L, 0.18),
    {
      steni: [
        path([[0, 0, 76], [W, 0, 76], [W, E, 76], [E, E, 76], [E, L + 2, 76], [0, L + 2, 76]]),
        path([[E, E, 72], [W, E, 72], [W, E, 76], [E, E, 76]]),
        path([[E, E, 72], [E, L + 2, 72], [E, L + 2, 76], [E, E, 76]]),
        path([[0, L + 2, 72], [E, L + 2, 72], [E, L + 2, 76], [0, L + 2, 76]]),
        path([[84, 14, 76], [124, 14, 76], [124, 44, 76], [84, 44, 76]]),
        path([[12, mid - 24, 76], [46, mid - 24, 76], [46, mid + 24, 76], [12, mid + 24, 76]]),
      ],
      linii: path([[104, 9, 76], [104, 9, 98], [104, 26, 98], [104, 26, 92]], false), ot: move(0, 0, 40), kade: [0.38, 0.72],
    },
    upBack(0, 68, 0.44), upBack(68, 136, 0.49), upBack(136, W, 0.54),
    upSide(32, (32 + L) / 2, 0.56), upSide((32 + L) / 2, L, 0.61),
    { steni: box(W, W + 58, 0, D, 0, 164), linii: path([[W, D, 50], [W + 58, D, 50]], false) + path([[W + 6, D, 58], [W + 52, D, 58], [W + 52, D, 94], [W + 6, D, 94]]) + handle(W + 12, W + 46, D, 88) + path([[W, D, 102], [W + 58, D, 102]], false), ot: move(70, 0, 0), kade: [0.24, 0.6] },
  ];
  if (ostrov) chasti.push(
    { steni: box(128, 236, 128, 180, 0, 72), linii: path([[182, 180, 0], [182, 180, 72]], false) + path([[176, 180, 40], [176, 180, 60]], false) + path([[188, 180, 40], [188, 180, 60]], false), ot: move(30, 70, 0), kade: [0.6, 0.9] },
    { steni: box(122, 242, 122, 186, 72, 77), ot: move(0, 0, 40), kade: [0.72, 1] },
  );
  return { viewBox: frame(chasti), chasti };
}

/** Детска стая: бюро под прозореца с чекмеджета в средата и гардероб до него. */
function byuro(): Chertezh {
  const [W, D] = [204, 54];
  const drawer = (z: number, open: number, a: number): Chast => ({ steni: tray(108, 148, 4, D - 2, z, z + 20), linii: handle(120, 136, D - 2, z + 14), ot: move(0, 70, 0), posle: move(0, open, 0), kade: [a, a + 0.32] });
  const chasti: Chast[] = [
    { steni: box(0, W, -4, 0, 0, 156), linii: path([[78, 0, 84], [186, 0, 84], [186, 0, 142], [78, 0, 142]]) + path([[83, 0, 89], [181, 0, 89], [181, 0, 137], [83, 0, 137]]) + path([[132, 0, 84], [132, 0, 142]], false), ot: move(0, -56, 0), kade: [0, 0.4] },
    { steni: box(0, 56, 0, D + 4, 0, 156), linii: path([[28, D + 4, 0], [28, D + 4, 156]], false) + path([[23, D + 4, 64], [23, D + 4, 96]], false) + path([[33, D + 4, 64], [33, D + 4, 96]], false), ot: move(-64, 0, 0), kade: [0.1, 0.5] },
    drawer(4, 0, 0.34), drawer(26, 0, 0.4), drawer(48, 20, 0.46),
    { steni: box(W - 4, W, 0, D, 0, 70), ot: move(54, 0, 0), kade: [0.26, 0.6] },
    { steni: box(56, W + 2, 0, D + 4, 70, 75), ot: move(0, 0, 44), kade: [0.52, 0.86] },
    { steni: [...box(160, 178, 10, 26, 75, 77)], linii: path([[169, 18, 77], [169, 18, 98], [156, 26, 104]], false) + path([[150, 24, 98], [158, 32, 98], [160, 28, 106], [153, 22, 106], [150, 24, 98]], false), ot: move(0, 0, 40), kade: [0.7, 1] },
  ];
  return { viewBox: frame(chasti), chasti };
}

/** ПДЧ в разрез: сърцевина от дървени частици и покритие с десен, което ляга отгоре. */
function pdch(): Chertezh {
  const [W, D] = [150, 84];
  const chip = (i: number, len: number) => { const a = i * 2.4; return [Math.cos(a) * 4, Math.sin(a) * 1.8, len] as const; };
  const front = Array.from({ length: 46 }, (_, i) => { const [u, v] = chip(i, 0); const x = 7 + ((i * 47) % (W - 14)), z = 8 + ((i * i * 5 + i * 3) % 17); return path([[x - u, D, z - v], [x + u, D, z + v]], false); }).join('');
  const sideFace = Array.from({ length: 27 }, (_, i) => { const [u, v] = chip(i + 3, 0); const y = 7 + ((i * 31) % (D - 14)), z = 8 + ((i * i * 3 + i * 7) % 17); return path([[W, y - u, z - v], [W, y + u, z + v]], false); }).join('');
  const grain = [12, 24, 33, 47, 58, 71].map((y, k) => path(Array.from({ length: 13 }, (_, i): P3 => [4 + i * 11.8, y + Math.sin(i * 0.8 + k) * 2.2, 33]), false)).join('');
  const chasti: Chast[] = [
    { steni: box(0, W, 0, D, 0, 3), ot: move(0, 0, -40), kade: [0, 0.42] },
    { steni: box(0, W, 0, D, 3, 29), linii: front + sideFace, ot: move(-60, 0, 0), kade: [0.16, 0.7] },
    { steni: box(0, W, 0, D, 29, 33), linii: grain, ot: move(0, 0, 50), posle: move(0, 0, 14), kade: [0.5, 1] },
  ];
  return { viewBox: frame(chasti, 18), chasti };
}

/** Вратички от МДФ: едната с фрезована рамка, другата гладка с гланц. */
function mdf(): Chertezh {
  const inset = (x: number, w: number, m: number, H: number, y: number) => path([[x + m, y, m], [x + w - m, y, m], [x + w - m, y, H - m], [x + m, y, H - m]]);
  const [W, H] = [66, 116];
  const corner = (x: number, a: number, b: number) => [[a, a, b, b], [W - a, a, W - b, b], [W - a, H - a, W - b, H - b], [a, H - a, b, H - b]].map(([x0, z0, x1, z1]) => path([[x + x0!, 7, z0!], [x + x1!, 7, z1!]], false)).join('');
  const chasti: Chast[] = [
    { steni: box(0, W, 0, 7, 0, H), linii: inset(0, W, 13, H, 7) + inset(0, W, 18, H, 7) + corner(0, 13, 18) + inset(0, W, 24, H, 7), ot: move(-56, 0, 0), kade: [0, 0.55] },
    { steni: box(W + 5, 2 * W + 5, 0, 7, 0, H), linii: path([[W + 16, 7, 62], [W + 44, 7, 104]], false) + path([[W + 24, 7, 60], [W + 50, 7, 99]], false) + path([[W + 38, 7, 16], [W + 58, 7, 46]], false), ot: move(60, 0, 0), posle: move(0, 14, 0), kade: [0.3, 0.85] },
  ];
  // По-широко поле, за да е линията дебела колкото при другите три
  const [x, y, w, h] = frame(chasti, 12).split(' ').map(Number) as [number, number, number, number];
  return { viewBox: `${x - 40} ${y} ${w + 80} ${h}`, chasti };
}

/** Плот с мивка и същия десен по гърба. */
function plot(): Chertezh {
  const W = 178;
  const vein = (pts: [number, number][], at: (u: number, v: number) => P3) => path(pts.map(([u, v]) => at(u, v)), false);
  const top = (u: number, v: number): P3 => [u, v, 9];
  const wall = (u: number, v: number): P3 => [u, 0, v];
  const chasti: Chast[] = [
    { steni: box(0, W, -5, 0, 0, 62), linii: vein([[8, 14], [26, 30], [38, 34], [58, 56]], wall) + vein([[38, 34], [52, 26], [74, 30], [96, 50]], wall) + vein([[104, 14], [122, 32], [146, 38], [170, 56]], wall), ot: move(0, 0, 56), kade: [0.3, 0.75] },
    { steni: [...box(0, W, 0, 66, 0, 9)], linii: vein([[6, 58], [22, 40], [40, 36], [58, 10]], top) + vein([[40, 36], [56, 48], [66, 62]], top) + vein([[150, 8], [160, 28], [174, 40]], top), ot: move(0, 70, 0), kade: [0, 0.5] },
    { steni: [path([[82, 14, 9], [140, 14, 9], [140, 52, 9], [82, 52, 9]]), path([[87, 19, 9], [135, 19, 9], [135, 47, 9], [87, 47, 9]])], ot: move(0, 0, 40), kade: [0.5, 0.84] },
    { steni: [], linii: path([[111, 8, 9], [111, 8, 38], [111, 28, 38], [111, 28, 31]], false), ot: move(0, 0, 44), kade: [0.64, 1] },
  ];
  return { viewBox: frame(chasti, 10), chasti };
}

/** Обков: чекмедже, което излиза по водачите си, и панта с чашка и рамо. */
function obkov(): Chertezh {
  const [W, D] = [92, 84];
  const cup = Array.from({ length: 24 }, (_, i): P3 => { const a = (i / 24) * 2 * Math.PI; return [206 + Math.cos(a) * 14, 5, 66 + Math.sin(a) * 14]; });
  const rail = (x: number, a: number): Chast => ({ steni: box(x, x + 5, 0, D, 0, 7), linii: path([[x + 5, 0, 3.5], [x + 5, D, 3.5]], false), ot: move(0, -60, 0), kade: [a, a + 0.36] });
  const chasti: Chast[] = [
    rail(-7, 0), rail(W + 2, 0.08),
    { steni: tray(0, W, 2, D, 6, 38), linii: path([[2, 4, 38], [2, 4, 12]], false) + path([[2, 50, 12], [2, 4, 12], [44, 4, 12]], false) + handle(W / 2 - 14, W / 2 + 14, D, 28), ot: move(0, 90, 0), posle: move(0, 22, 0), kade: [0.24, 0.66] },
    { steni: box(176, 236, 0, 5, 24, 114), ot: move(60, 0, 0), kade: [0.4, 0.74] },
    { steni: [path(cup)], ot: move(0, 30, 0), kade: [0.6, 0.84] },
    { steni: box(201, 211, 5, 42, 62, 71), linii: path([[206, 18, 71], [206, 36, 71]], false), ot: move(0, 50, 0), kade: [0.68, 0.94] },
    { steni: box(194, 218, 42, 46, 54, 79), ot: move(0, 60, 0), kade: [0.76, 1] },
  ];
  return { viewBox: frame(chasti, 22), chasti };
}

/** Жилище отгоре: стените се изчертават, после мебелите идват в стаите. */
function dom(): Chertezh {
  const chasti: Chast[] = [
    line('M275 210L340 210L340 0L0 0L0 210L240 210', 0, 0.3),
    line('M275 216L346 216L346 -6L-6 -6L-6 216L240 216L240 210M275 216L275 210', 0.05, 0.36),
    line('M128 0L128 88M133 0L133 88M128 88L133 88M128 116L128 150M133 116L133 150M128 116L133 116M128 150L133 150M128 178L128 210M133 178L133 210M128 178L133 178M0 118L128 118M0 123L128 123M133 128L205 128L205 133L133 133M262 128L340 128M262 128L262 133L340 133', 0.2, 0.52),
    line('M128 88L100 88C100 103.5 112.5 116 128 116M128 150L100 150C100 165.500 112.5 178 128 178M240 210L240 175C259.3 175 275 190.700 275 210', 0.36, 0.6),
    item([rect(4, 30, 68, 56), rect(9, 35, 14, 20), rect(9, 61, 14, 20)], [-70, -30], 0.4, 'M32 30L32 86'),
    item([rect(4, 12, 14, 14), rect(4, 90, 14, 14)], [-60, 20], 0.46),
    item([rect(76, 4, 48, 20)], [10, -60], 0.5, 'M100 4L100 24'),
    item([rect(137, 4, 120, 22), rect(162, 8, 24, 14)], [0, -64], 0.46, 'M208 8L226 8L226 22L208 22L208 8M217 12L217 18M213 15L221 15'),
    item([rect(152, 58, 9, 14), rect(152, 78, 9, 14), rect(213, 58, 9, 14), rect(213, 78, 9, 14), rect(163, 54, 48, 42)], [0, 60], 0.56),
    item([rect(326, 34, 10, 66)], [64, 0], 0.54, 'M322 46L322 88'),
    item([rect(262, 34, 28, 66), rect(262, 34, 8, 66)], [50, -50], 0.6, 'M270 67L290 67'),
    item([rect(4, 180, 76, 26), rect(8, 184, 12, 18)], [-60, 40], 0.5),
    item([rect(4, 127, 52, 18), rect(22, 148, 14, 12)], [-64, 0], 0.58),
    item([rect(137, 190, 62, 16), rect(203, 192, 30, 14)], [0, 60], 0.62, 'M157.700 190L157.700 206M178.300 190L178.300 206'),
  ];
  return { viewBox: '-10 -10 360 230', chasti };
}

/** Лист от огледа: скица, отметки една след друга и молив. */
function list(): Chertezh {
  const A = (-7 * Math.PI) / 180;
  /** Листът е леко завъртян, като оставен на масата */
  const turn = (d: string) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${n(+x * Math.cos(A) - +y * Math.sin(A))} ${n(+x * Math.sin(A) + +y * Math.cos(A))}`);
  const row = (i: number) => 112 + i * 24;
  const tick = (i: number) => line(turn(`M22 ${row(i) + 1}L27 ${row(i) + 8}L40 ${row(i) - 9}`), 0.5 + i * 0.12, 0.62 + i * 0.12);
  const wide = [92, 74, 98, 60];
  const chasti: Chast[] = [
    { steni: [turn('M8 8L158 8L158 214L8 214Z')], ot: [-46, 26], kade: [0, 0.3] },
    { steni: [turn('M0 0L150 0L150 206L128 206L0 206Z')], ot: [40, 50], kade: [0, 0.34] },
    line(turn('M18 22L132 22M18 22L18 88L132 88L132 22M18 44L132 44M18 62L132 62M47 22L47 44M75 22L75 44M104 22L104 44M47 62L47 88M75 62L75 88M104 62L104 88'), 0.26, 0.56),
    line(turn('M18 14L132 14M15 17L21 11M129 17L135 11'), 0.44, 0.58),
    line(turn([0, 1, 2, 3].map((i) => rect(20, row(i) - 5, 12, 12) + `M44 ${row(i) + 1}L${44 + wide[i]!} ${row(i) + 1}`).join('')), 0.36, 0.7),
    tick(0), tick(1), tick(2), tick(3),
    { steni: [turn('M42 176L54 164L128 110L136 121L62 175Z'), turn('M128 110L136 121L143 116L135 105Z')], linii: turn('M54 164L62 175M58 169.500L132 115.500'), ot: [90, -60], posle: [16, -6], kade: [0.5, 1] },
  ];
  return { viewBox: frame(chasti), chasti };
}

/** План отгоре: само линии, които се изчертават една след друга. */
function plan(): Chertezh {
  const chasti = [
    line('M0 0L300 0L300 200L190 200M130 200L0 200L0 0', 0, 0.35),
    line('M-7 -7L307 -7L307 207L190 207L190 200M130 200L130 207L-7 207L-7 -7', 0.06, 0.42),
    line('M110 -7L110 0M200 -7L200 0M110 -3.5L200 -3.5', 0.3, 0.45),
    line('M130 200L130 140C163 140 190 167 190 200', 0.36, 0.55),
    line('M0 46L254 46L254 200M46 0L46 46M106 0L106 46M206 0L206 46M254 46L300 46M254 106L300 106', 0.4, 0.72),
    line('M122 9L190 9L190 37L122 37ZM156 9L156 37M156 2L156 16', 0.6, 0.8),
    line('M264 56L290 56L290 96L264 96ZM271 66L283 66M271 86L283 86M277 60L277 72M277 80L277 92', 0.64, 0.84),
    line('M84 96L184 96L184 128L84 128ZM100 138L116 138M126 138L142 138M152 138L168 138', 0.7, 0.9),
    line('M0 -26L300 -26M-4 -21L4 -31M296 -21L304 -31M42 -21L50 -31M202 -21L210 -31M-26 0L-26 200M-31 4L-21 -4M-31 204L-21 196', 0.78, 1),
  ];
  return { viewBox: '-40 -40 356 256', chasti };
}

export const chertezhi = { kuhnya: kuhnya(), kuhnyaUglova: uglova(false), kuhnyaOstrov: uglova(true), byuro: byuro(), garderob: garderob(), leglo: leglo(), antre: antre(), tv: tv(), plan: plan(), dom: dom(), zamervane: zamervane(), mostri: mostri(), pdch: pdch(), mdf: mdf(), plot: plot(), obkov: obkov(), vratichki: vratichki(), garderobOtpred: garderobOtpred(), staya: staya(), koridor: koridor(), stena: stena(), list: list() };

/** Скиците, които показват готова мебел. Имената се пишат в proekt.yaml (skitsa) */
export const SKITSI = { prava: 'kuhnya', uglova: 'kuhnyaUglova', ostrov: 'kuhnyaOstrov', garderob: 'garderob', leglo: 'leglo', byuro: 'byuro', antre: 'antre', tv: 'tv' } as const;
export type Skitsa = keyof typeof SKITSI;
/** Ако проектът не е избрал скица, тя е според първия му вид */
export const skitsaZa = { kuhni: 'uglova', garderobi: 'garderob', spalni: 'leglo', antreta: 'antre', 'tv-sektsii': 'tv' } as const;
