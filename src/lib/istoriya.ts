import type { Chast, Chertezh } from './izometriya';

/**
 * Една кухня от празната стая до вратичките, начертана по снимката от началния екран
 * (src/assets/hero/kuhnya-royal.jpg, 1078×1351): координатите са в нейните пиксели, за да съвпаднат линиите,
 * когато чертежът премине в снимка. Сглобява я scripts/sglobyavane.ts.
 */
type P = [number, number];
const pts = (p: P[], close = true) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`).join('') + (close ? 'Z' : '');
const seg = (...p: P[]) => pts(p, false);
const lerp = ([a, b]: P, [c, d]: P, t: number): P => [a + (c - a) * t, b + (d - b) * t];
type Quad = [P, P, P, P];
/** Точка в четириъгълник: u е по ширината, v надолу. Така рафтовете и рамките следват перспективата. */
const inside = ([a, b, c, d]: Quad, u: number, v: number) => lerp(lerp(a, b, u), lerp(d, c, u), v);
const inset = (q: Quad, fx: number, fy: number) => pts([inside(q, fx, fy), inside(q, 1 - fx, fy), inside(q, 1 - fx, 1 - fy), inside(q, fx, 1 - fy)]);
const across = (q: Quad, v: number) => seg(inside(q, 0, v), inside(q, 1, v));
const down = (q: Quad, u: number) => seg(inside(q, u, 0), inside(q, u, 1));
const tick = (...p: P[]) => p.map(([x, y]) => seg([x - 8, y + 10], [x + 8, y - 10])).join('');
const size = (a: P, b: P) => seg(a, b) + tick(a, b);

/** Кадърът: цялата кухня без излишния таван и под */
export const KADAR = { x: 0, y: 336, w: 1078, h: 922 } as const;
/** Докъде стига чертежът (data-hod) и къде започва снимката */
export const KRAY = 2.6;
export const SNIMKA: [number, number] = [1.96, 2.58];

type Etap = 'staya' | 'merki' | 'korpusi' | 'vratichki';
interface Part { etap: Etap; steni?: string[]; linii?: string; ot?: P }
/** Кога тръгва и кога завършва всеки етап, докато стъпките минават */
const SPAN: Record<Etap, [number, number]> = { staya: [0, 0.12], merki: [0.5, 0.85], korpusi: [1.02, 1.42], vratichki: [1.58, 1.94] };

const tall: Quad = [[186, 404], [270, 479], [257, 1062], [166, 1196]];
const upLeft: Quad = [[270, 524], [329, 562], [327, 693], [267, 693]];
const upRight: Quad = [[697, 568], [792, 511], [795, 698], [700, 694]];
const lowBack: Quad = [[338, 810], [690, 808], [692, 943], [336, 949]];
const lowLeft: Quad = [[262, 862], [338, 810], [336, 949], [257, 1062]];
const lowRight: Quad = [[692, 808], [798, 876], [800, 1090], [692, 943]];
const tower: Quad = [[851, 421], [1036, 427], [1050, 1172], [863, 1180]];
const door = (q: Quad, fx: number, fy: number, grip: [P, P], ot: P): Part => ({ etap: 'vratichki', steni: [pts(q)], linii: inset(q, fx, fy) + seg(...grip), ot });

const parts: Part[] = [
  // Разговор: празната стая с прозореца
  { etap: 'staya', linii: pts([[274, 545], [750, 549], [750, 907], [274, 907]]) + seg([274, 545], [0, 377]) + seg([750, 549], [1078, 355]) + seg([274, 907], [0, 1158]) + seg([750, 907], [1078, 1205]) },
  { etap: 'staya', steni: [pts([[361, 577], [664, 580], [664, 692], [672, 694], [672, 757], [354, 759], [354, 694], [361, 692]])], linii: seg([466, 578], [467, 757]) + seg([566, 580], [566, 757]) + pts([[383, 594], [454, 594], [454, 740], [383, 740]]) + pts([[474, 588], [556, 589], [556, 742], [474, 742]]) + pts([[576, 596], [643, 597], [643, 742], [576, 742]]) },
  // Оглед и замерване: ширина, височина, дълбочина, прозорец и парапет
  { etap: 'merki', linii: size([288, 930], [736, 930]) },
  { etap: 'merki', linii: size([200, 512], [200, 962]) },
  { etap: 'merki', linii: size([770, 948], [990, 1148]) },
  { etap: 'merki', linii: size([361, 562], [664, 564]) },
  { etap: 'merki', linii: size([510, 768], [510, 897]) },
  // 3D проект: корпусите без вратички
  { etap: 'korpusi', steni: [pts([[338, 810], [690, 808], [692, 943], [697, 958], [328, 965], [336, 949]])], linii: across(lowBack, 1) + [0.315, 0.503, 0.685].map((u) => down(lowBack, u)).join('') + across(lowBack, 0.52), ot: [0, 90] },
  { etap: 'korpusi', steni: [pts(upLeft)], linii: across(upLeft, 0.5) + down(upLeft, 0.34) + down(upLeft, 0.68), ot: [-60, -60] },
  { etap: 'korpusi', steni: [pts(upRight)], linii: across(upRight, 0.5) + down(upRight, 0.4), ot: [60, -60] },
  { etap: 'korpusi', steni: [pts([[262, 862], [338, 810], [336, 949], [328, 965], [165, 1217], [166, 1196], [257, 1062]])], linii: seg([166, 1196], [336, 949]) + down(lowLeft, 0.7) + across(lowLeft, 0.52), ot: [-80, 70] },
  { etap: 'korpusi', steni: [pts([[0, 395], [186, 404], [165, 1249], [0, 1257]]), pts(tall)], linii: [0.11, 0.3, 0.48, 0.67, 0.84].map((v) => across(tall, v)).join(''), ot: [-150, 0] },
  { etap: 'korpusi', steni: [pts([[692, 808], [798, 876], [800, 1090], [872, 1180], [872, 1212], [697, 958], [692, 943]])], linii: seg([692, 943], [800, 1090]) + down(lowRight, 0.42) + across(lowRight, 0.36) + across(lowRight, 0.68), ot: [80, 70] },
  { etap: 'korpusi', steni: [pts([[792, 466], [851, 421], [863, 1180], [800, 1092]]), pts(tower), pts([[872, 1180], [1050, 1172], [1050, 1204], [872, 1212]])], linii: [[545, 547], [667, 668], [793, 790], [918, 915], [1047, 1040]].map(([a, b]) => seg([853 + (a! - 421) / 63, a!], [1037 + (b! - 427) / 53, b!])).join('') + seg([862, 674], [1040, 788]) + seg([1041, 797], [864, 915]), ot: [150, 0] },
  // Изработка: плотът с мивката и котлоните, после вратичките
  { etap: 'vratichki', steni: [pts([[264, 788], [274, 782], [750, 780], [797, 797], [798, 868], [692, 800], [340, 803], [264, 852]]), pts([[340, 803], [692, 800], [692, 808], [338, 810]]), pts([[264, 852], [340, 803], [338, 810], [262, 862]]), pts([[692, 800], [798, 868], [798, 876], [692, 808]]), pts([[462, 785], [601, 784], [609, 799], [455, 800]]), pts([[703, 802], [774, 800], [797, 806], [797, 826], [742, 826]])], linii: seg([544, 784], [544, 742], [530, 736]) + seg([470, 788], [556, 788]), ot: [0, -70] },
  door([[340, 812], [447, 811], [446, 944], [338, 946]], 0.12, 0.09, [[376, 817], [412, 817]], [0, 110]),
  door([[451, 811], [513, 811], [512, 943], [450, 944]], 0.15, 0.09, [[464, 817], [501, 817]], [0, 125]),
  door([[517, 811], [577, 810], [577, 942], [516, 943]], 0.15, 0.09, [[530, 817], [565, 817]], [0, 140]),
  door([[581, 810], [683, 810], [683, 941], [581, 942]], 0.12, 0.09, [[616, 815], [650, 815]], [0, 155]),
  door([[263, 864], [314, 829], [310, 980], [258, 1058]], 0.14, 0.08, [[285, 855], [306, 842]], [90, 90]),
  door([[185, 408], [269, 482], [268, 536], [184, 486]], 0.13, 0.2, [[218, 497], [252, 515]], [110, 20]),
  door([[184, 491], [268, 542], [262, 858], [175, 920]], 0.13, 0.05, [[210, 890], [244, 870]], [120, 20]),
  door([[174, 928], [261, 866], [256, 1062], [167, 1192]], 0.13, 0.08, [[210, 910], [244, 889]], [130, 40]),
  door([[270, 524], [308, 548], [307, 692], [267, 692]], 0.14, 0.08, [[276, 684], [298, 684]], [80, 40]),
  door([[697, 570], [733, 549], [735, 694], [700, 692]], 0.16, 0.08, [[708, 685], [726, 686]], [-80, 40]),
  door([[737, 546], [790, 514], [794, 696], [738, 694]], 0.14, 0.08, [[752, 687], [778, 688]], [-90, 40]),
  { etap: 'vratichki', steni: [pts([[694, 812], [737, 840], [737, 1010], [695, 936]]), pts([[699, 842], [732, 866], [732, 952], [699, 912]])], linii: seg([692, 833], [735, 862]), ot: [-90, 80] },
  { etap: 'vratichki', steni: [pts([[738, 838], [799, 877], [800, 1088], [738, 1008]])], linii: seg([738, 878], [799, 918]) + seg([738, 938], [800, 1004]) + seg([753, 858], [776, 872]) + seg([753, 924], [776, 942]) + seg([753, 998], [777, 1020]), ot: [-90, 100] },
];

const ORDER: Etap[] = ['staya', 'merki', 'korpusi', 'vratichki'];
/** Частите на един етап идват една след друга, а не всички наведнъж */
function build(chosen: Part[], span: (e: Etap) => [number, number]): Chertezh {
  const chasti = chosen.map((p): Chast => {
    const [a, b] = span(p.etap);
    const same = chosen.filter((q) => q.etap === p.etap);
    const at = same.length > 1 ? same.indexOf(p) / (same.length - 1) : 0;
    const start = a + (b - a) * 0.45 * at;
    return { steni: p.steni ?? [], linii: p.linii, ot: p.ot ?? [0, 0], kade: [start, start + (b - a) * 0.55] };
  });
  return { viewBox: `${KADAR.x} ${KADAR.y} ${KADAR.w} ${KADAR.h}`, chasti };
}

/** Целият ход, който върви до стъпките */
export const istoriya = build(parts, (e) => SPAN[e]);
/** По един кадър за първите четири стъпки: каквото вече е станало и новото. Петият е снимката. */
export const kadri = ORDER.map((etap, i) => build(parts.filter((p) => ORDER.indexOf(p.etap) <= i), (e) => (e === etap ? [0.1, 1] : [0, 0.3])));
