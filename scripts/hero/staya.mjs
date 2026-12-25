// Чертежът на стаята с мебели за началния екран и редът, в който моливът я оцветява.
// Геометрията е по src/assets/hero/staya.jpg (2000×1183).
// Пускане: npm run hero
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { handLine, n1, reseed, rnd } from '../lib/hand.mjs';

const W = 2000;
const H = 1183;
reseed(23);
/** Точките са отчетени върху голямата визуализация (2353 точки ширина), от която е изрязан кадърът. */
const P = ([x, y]) => [((x - 38) * W) / 2300, ((y - 60) * W) / 2300];

// ====================================================================== чертеж
const base = [];
const detail = [];
const push = (list, d, w, o) => list.push(`<path pathLength="1" d="${d}"${w ? ` stroke-width="${w}"` : ''}${o ? ` opacity="${o}"` : ''}/>`);
/** Всяка отсечка се тегли отделно, за да останат ъглите остри. */
const hand = (pts, opts) => pts.slice(1).map((q, i) => handLine([P(pts[i]), P(q)], opts)).join('');
const L = (list, pts, w = 2, opts) => push(list, hand(pts, { over: 4, amp: 1, step: 110, ...opts }), w);
const thin = (list, pts, w = 1.3, o = 0.6, opts) => push(list, hand(pts, { over: 1, amp: 0.7, step: 110, ...opts }), w, o);
const sides = (p) => p.map((q, i) => handLine([P(q), P(p[(i + 1) % p.length])], { over: 2, amp: 0.7, step: 130 })).join('');
const loop = (list, p, w = 1.7, o) => push(list, sides(p), w, o);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
/** Рамка във вратичката: еднакъв кант от всички страни */
const inset = ([a, b, c, d], fx, fy) => {
  const at = (u, v) => lerp(lerp(a, b, u), lerp(d, c, u), v);
  return [at(fx, fy), at(1 - fx, fy), at(1 - fx, 1 - fy), at(fx, 1 - fy)];
};
/** Парче от фасада между две отвесни линии; горният и долният ръб вървят по перспективата */
const slice = ([a, b, c, d], t0, t1) => [lerp(a, b, t0), lerp(a, b, t1), lerp(d, c, t1), lerp(d, c, t0)];

// ---------- стаята ----------
L(base, [[884, 313], [1607, 314], [1684, 236]], 1.7);
L(base, [[884, 943], [1592, 943], [1607, 950]], 1.7);
thin(base, [[1590, 314], [1590, 943]], 1.4, 0.7);

// ---------- кухнята ----------
const tall = [[38, 93], [161, 166], [161, 1071], [38, 1120]];
loop(base, tall, 2.2);
L(base, [[38, 797], [161, 779]], 1.8);
L(base, [[38, 1169], [155, 1101], [428, 962], [866, 965]], 2);
const upperLeft = [[161, 197], [379, 324], [379, 573], [161, 541]];
loop(base, upperLeft, 2);
loop(base, rect(379, 326, 871, 573), 2);
const lowerLeft = [[163, 777], [433, 742], [433, 940], [163, 1062]];
loop(base, lowerLeft, 2);
loop(base, rect(441, 741, 861, 938), 2);
L(base, [[163, 752], [437, 727], [886, 726], [886, 740], [438, 741], [163, 777], [163, 752]], 1.9, { over: 0 });
thin(base, [[163, 734], [350, 721], [886, 721]], 1.4, 0.7);
L(base, [[350, 578], [350, 721]], 1.5);
L(base, [[866, 741], [866, 966], [884, 942]], 1.6);

// ---------- ТВ секцията ----------
loop(base, rect(895, 316, 1026, 798), 2);
loop(base, rect(1026, 313, 1495, 793), 1.9);
loop(base, rect(1092, 486, 1434, 682), 2.4);
loop(base, [[867, 794], [1560, 794], [1582, 808], [1582, 817], [867, 817]], 1.9);
loop(base, rect(867, 817, 1578, 912), 2);

// ---------- гардеробът ----------
loop(base, [[1607, 297], [1684, 234], [1684, 1002], [1607, 950]], 2);
loop(base, rect(1684, 234, 2305, 1001), 2.3);
loop(base, rect(1684, 241, 2297, 976), 1.6);
L(base, [[1684, 386], [2297, 386]], 1.8);
loop(base, rect(1913, 387, 2085, 880), 1.9);

// ---------- подробностите ----------
const frame = (door, fx, fy) => loop(detail, inset(door, fx, fy), 1.2, 0.65);
frame([[38, 93], [161, 166], [161, 779], [38, 797]], 0.09, 0.03);
frame([[38, 797], [161, 779], [161, 1071], [38, 1120]], 0.09, 0.06);
for (const [a, b] of [[0, 0.225], [0.225, 0.63], [0.63, 1]]) {
  const door = slice(upperLeft, a, b);
  if (a) L(detail, [door[0], door[3]], 1.6);
  frame(door, 0.11, 0.07);
}
for (const [a, b] of [[379, 474], [474, 588], [588, 751], [751, 871]]) {
  if (a > 379) L(detail, [[a, 326], [a, 573]], 1.6);
  frame(rect(a, 326, b, 573), 17 / (b - a), 0.07);
}
for (const [a, b] of [[0, 0.3], [0.3, 0.59], [0.59, 0.815], [0.815, 1]]) {
  const door = slice(lowerLeft, a, b);
  if (a) L(detail, [door[0], door[3]], 1.6);
  frame(door, 0.12, 0.07);
}
for (const x of [568, 734]) L(detail, [[x, 741], [x, 938]], 1.6);
for (const y of [787, 843]) L(detail, [[441, y], [568, y]], 1.5);
for (const [y0, y1] of [[787, 843], [843, 938]]) frame(rect(441, y0, 568, y1), 0.08, 0.14);
frame(rect(734, 741, 861, 938), 0.12, 0.08);
L(detail, [[568, 902], [734, 902]], 1.5);
thin(detail, [[568, 772], [734, 772]], 1.4, 0.8);
loop(detail, rect(578, 779, 723, 785), 1.3);
loop(detail, rect(592, 794, 709, 874), 1.5);
for (const x of [587, 651, 687]) { const [cx, cy] = P([x, 756]); push(detail, `M${n1(cx - 6)} ${n1(cy)}a6 6 0 1 0 12 0a6 6 0 1 0-12 0`, 1.3); }
loop(detail, [[575, 727], [600, 720], [760, 720], [741, 727]], 1.4);
loop(detail, [[168, 744], [248, 731], [374, 733], [296, 746]], 1.4);
L(detail, [[217, 736], [217, 658], [225, 651], [276, 651], [276, 662]], 2, { over: 0 });
L(detail, [[224, 736], [224, 664], [229, 659], [269, 659]], 1.4, { over: 0 });
loop(detail, rect(309, 679, 327, 698), 1.2, 0.7);
thin(detail, [[163, 549], [350, 578], [871, 578]], 1.2, 0.7);
for (const [x0, x1, y] of [[352, 884, 612], [352, 884, 650], [352, 884, 688], [166, 348, 606], [166, 300, 652]]) thin(detail, [[x0, y], [x1, y + 2]], 1, 0.35, { amp: 2, step: 50, over: 0 });

for (const y of [420, 520, 619, 712]) { L(detail, [[901, y], [1017, y]], 1.6); thin(detail, [[901, y + 6], [1017, y + 6]], 1.1, 0.7); }
L(detail, [[1017, 322], [1017, 798]], 1.4);
thin(detail, [[907, 343], [907, 795]], 1.1, 0.6);
/** Летвите: всяка втора е по-бледа, за да не се слеят в сиво */
for (let x = 1040, i = 0; x < 1490; x += 14.2, i++) {
  const o = i % 2 ? 0.4 : 0.7;
  if (x > 1088 && x < 1438) { thin(detail, [[x, 316], [x, 484]], 1.2, o); thin(detail, [[x, 685], [x, 791]], 1.2, o); }
  else thin(detail, [[x, 316], [x, 791]], 1.2, o);
}
for (const x of [1081, 1356]) L(detail, [[x, 817], [x, 912]], 1.7);
thin(detail, [[867, 808], [1582, 808]], 1.2, 0.7);

for (const x of [1798, 1911, 2087, 2192]) L(detail, [[x, 241], [x, 386]], 1.6);
for (const x of [1798, 2192]) L(detail, [[x, 386], [x, 976]], 1.6);
for (const x of [1910, 2088]) L(detail, [[x, 386], [x, 976]], 1.4);
L(detail, [[1916, 880], [2085, 880]], 1.6);
for (const x of [1791, 1807, 2185, 2201]) push(detail, handLine([P([x, 672]), P([x, 743])], { over: 0, amp: 0.3 }), 4);
loop(detail, [[1918, 480], [2064, 478], [2075, 484], [2075, 489], [1918, 497]], 1.4);
thin(detail, [[1918, 392], [2020, 420], [2078, 392]], 1.2, 0.7);
thin(detail, [[2030, 500], [2030, 845]], 1.2, 0.7);
loop(detail, [[1919, 851], [2022, 844], [2077, 857], [2077, 869], [1919, 870]], 1.4);
for (const x of [1928, 1959, 1989, 2018]) { const [a, b] = P([x, 537]); push(detail, `M${n1(a)} ${n1(b)}v14q0 9 -5 9M${n1(a)} ${n1(b + 13)}q7 0 7-8`, 2.2); }
/** Дъбът: дълги жилки */
const grain = (quad, count) => { for (let i = 0; i < count; i++) { const [a, , , d] = slice(quad, (i + 0.5) / count, 1); const s = 0.04 + Math.abs(rnd()) * 0.3; thin(detail, [lerp(a, d, s), lerp(a, d, s + 0.35 + Math.abs(rnd()) * 0.3)], 1, 0.45, { amp: 2, step: 60, over: 0 }); } };
grain([[1607, 297], [1684, 234], [1684, 1002], [1607, 950]], 9);
grain(rect(1922, 575, 2026, 835), 6);
grain(rect(909, 720, 1015, 795), 3);

// лампата, килимът и дъските
const [lx, ly] = P([1143, 88]);
push(detail, `M${n1(lx - 64)} ${n1(ly)}a64 18 0 0 1 128 0v14a64 26 0 0 1-128 0ZM${n1(lx - 64)} ${n1(ly + 8)}a64 16 0 0 0 128 0`, 1.6);
loop(detail, [[757, 1078], [1620, 1078], [1865, 1384], [537, 1384]], 1.8);
thin(detail, [[770, 1086], [1608, 1086]], 1, 0.5);
for (const [x0, x1, y] of [[520, 840, 1004], [980, 1400, 990], [1700, 2320, 1040], [200, 520, 1130], [1780, 2330, 1150], [60, 400, 1240], [1880, 2330, 1262], [80, 480, 1350]]) thin(detail, [[x0, y], [x1, y]], 1.1, 0.4, { over: 0 });

const sketch = { width: W, height: H, base: base.join(''), detail: detail.join('') };
writeFileSync(new URL('../../src/components/hero/staya.json', import.meta.url), JSON.stringify(sketch));

// ==================================================================== оцветяване
// Всяка точка от картата пази кога моливът минава през нея (0–250). Частите са записани отляво надясно. Моливът върви така: кухня, ТВ секция, гардероб.
// Браузърите помнят картинките от /hero/ цяла година: при промяна на картата сменете и името ѝ, тук и в Hero.astro.
/** [точки, ъгъл на щриха в градуси, начало, край, разстояние между щрихите] */
const parts = [
  [rect(0, 0, 2400, 330), 12, 0.12, 0.9, 30], // таван
  [[[0, 1180], [430, 962], [866, 966], [1590, 943], [1684, 1002], [2400, 1002], [2400, 1500], [0, 1500]], -8, 0.16, 0.92, 26], // под
  [rect(1495, 300, 1610, 950), 70, 0.56, 0.68, 18],
  [rect(2300, 230, 2400, 1002), 80, 0.86, 0.95, 18],
  [[[161, 541], [379, 573], [886, 573], [886, 722], [350, 722], [163, 752]], 3, 0.12, 0.28, 15], // гръб
  [[[163, 750], [437, 725], [886, 720], [886, 741], [437, 742], [163, 778]], 3, 0.1, 0.2, 10], // плот
  [tall, 78, 0, 0.14, 17],
  [upperLeft, 74, 0.05, 0.19, 15],
  [rect(379, 320, 884, 578), 68, 0.12, 0.29, 16],
  [[...lowerLeft.slice(0, 3), [428, 964], [155, 1102]], 74, 0.03, 0.2, 15],
  [rect(434, 741, 884, 966), 66, 0.16, 0.32, 15],
  [rect(568, 740, 734, 902), 60, 0.2, 0.32, 11],
  [rect(890, 314, 1027, 798), 80, 0.3, 0.44, 14],
  [rect(1027, 312, 1496, 794), 88, 0.34, 0.6, 14.2],
  [rect(1091, 485, 1435, 683), 28, 0.42, 0.58, 13],
  [rect(866, 793, 1583, 913), 6, 0.36, 0.56, 14],
  [rect(884, 913, 1590, 944), 2, 0.44, 0.6, 10],
  [[[1606, 296], [1684, 233], [1684, 1003], [1606, 951]], 86, 0.54, 0.68, 14],
  [rect(1684, 233, 1912, 1002), 72, 0.58, 0.78, 17],
  [rect(1912, 233, 2086, 1002), 82, 0.66, 0.84, 14],
  [rect(2086, 233, 2306, 1002), 72, 0.72, 0.92, 17],
];
const K = 3.2; // точки от снимката на точка от картата
const mw = Math.round(W / K);
const mh = Math.round(H / K);
const inside = (poly, x, y) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
const chance = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const shaded = parts.map(([points, angle, from, to, gap]) => {
  const poly = points.map(P);
  const a = (angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(a), Math.sin(a)];
  const us = poly.map(([x, y]) => x * cos + y * sin);
  const vs = poly.map(([x, y]) => y * cos - x * sin);
  return { poly, cos, sin, from, to, gap, u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs) };
});
/** Таванът и подът минават през цялата стая, затова следват мебелите по ширина, а не щрих по щрих от единия ръб. */
const wide = 2;
const map = Buffer.alloc(mw * mh);
for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) {
  const x = (i + 0.5) * K;
  const y = (j + 0.5) * K;
  let n = shaded.length - 1;
  while (n > 0 && !inside(shaded[n].poly, x, y)) n--;
  const p = shaded[n];
  const u = x * p.cos + y * p.sin;
  const v = y * p.cos - x * p.sin + Math.sin(u / 60 + n) * 3 + Math.sin(u / 19 + n * 3);
  const at = (v - p.v0) / p.gap;
  const stroke = Math.floor(at);
  const count = (p.v1 - p.v0) / p.gap + 1;
  let along = (u - p.u0) / (p.u1 - p.u0);
  const first = at - stroke < 0.5 + chance(stroke + n * 50) * 0.2;
  let s;
  if (n < wide) s = along + (chance(stroke + n * 31) - 0.5) * 0.16;
  else { if (stroke % 2) along = 1 - along; s = (stroke + along) / count; }
  s = Math.min(1, Math.max(0, s));
  const t = p.from + (p.to - p.from) * (n < wide ? 0.88 * s + (first ? 0 : 0.12) : (first ? 0 : 0.34) + 0.66 * s) + chance(i * 1.37 + j * 71.3) * 0.02;
  map[j * mw + i] = Math.round(Math.min(0.98, Math.max(0, t)) * 255);
}
const { size } = await sharp(map, { raw: { width: mw, height: mh, channels: 1 } }).webp({ quality: 72, effort: 6 }).toFile(fileURLToPath(new URL('../../public/hero/moliv-ot-kuhnyata.webp', import.meta.url)));
console.log(`Чертеж: ${base.length} основни и ${detail.length} допълнителни щриха, ${Math.round(JSON.stringify(sketch).length / 1024)} KB. Карта ${mw}×${mh}, ${Math.round(size / 1024)} KB`);
