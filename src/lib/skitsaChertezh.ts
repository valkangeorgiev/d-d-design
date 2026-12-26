import { box, iso, n, path, size, type P3 } from './izometriya';
import { FORMI, type Forma, type Skitsa } from './skitsa';

/**
 * Рисува скицата от „Начертайте своите мебели“ по избраните форма и размери. Мерките са в сантиметри.
 * Мебелите стоят в обща стая с отворени към нас стени. Парчетата имат имена, за да може скриптът
 * да дорисува новите и да махне излишните, без да пипа останалите.
 */
export interface Parche { klyuch: string; svg: string }
/** Стая (koya е soba-0, soba-1…) или мебел (поредният ѝ номер в скицата). x и y са мястото ѝ на листа. */
export interface Grupa { koya: string | number; x: number; y: number; parcheta: Parche[] }
export interface Risunak { viewBox: string; shirina: number; grupi: Grupa[] }
type Otvor = { ot: number; do: number; z0: number; z1: number };
interface Mebel { w: number; d: number; h: number; otvor?: Otvor; parcheta: Parche[] }

/** Дълбочини и височини, с каквито се правят кухните */
const DEPTH = 60;
const TOP = 90;
const BODY = 86;
const PLINTH = 10;
const UPPER_DEPTH = 35;
const UPPER = [145, 215] as const;
const ISLAND_DEPTH = 90;
const AISLE = 100;
const BED = 92;
/** Листът е 4:3. Малката мебел не се разпъва до ръбовете му, за да личи, че е малка. */
const LIST = 4 / 3;
const MIN_VIEW = 480;
/** Разстояние между две стаи на листа */
const GAP = 60;

/**
 * Дели дължината на шкафове по 60 см. Остатък под 30 см не става за отделен шкаф,
 * затова се поделя с последния: всички вратички излизат между 30 и 60 см.
 */
function cabinetWidths(length: number): number[] {
  const full = Math.floor(length / 60);
  const rest = length - full * 60;
  if (rest === 0) return Array<number>(full).fill(60);
  if (rest >= 30 || full === 0) return [...Array<number>(full).fill(60), rest];
  return [...Array<number>(full - 1).fill(60), (60 + rest) / 2, (60 + rest) / 2];
}

/** Как ред от шкафове ляга в стаята: u върви по дължината, d е дълбочината. */
type At = (u: number, d: number, z: number) => P3;
type Kind = 'vrata' | 'chekmedzheta' | 'furna' | 'grab';
/** Коя част от мебелта е, за да получи своя цвят. Поредният номер е от zoni в skitsa.ts; null остава хартия. */
type Zone = 0 | 1 | 2 | null;

/** Тези заемат и лявата стена. В една стая се побира само една такава, останалите мебели са до нея по дългата стена. */
const DO_LYAVATA = new Set<Forma>(['uglova', 'p', 'garderob-uglov', 'detska-byuro', 'detska-leglo']);

/** Нарежда мебелите по стаи: ъгловата е първа, а правите продължават надясно по същата стена. */
export function drawSketch(mebeli: Pick<Skitsa, 'forma' | 'razmeri'>[]): Risunak {
  const drawn = mebeli.map((m, i) => ({ i, corner: DO_LYAVATA.has(m.forma), ...drawPiece(m) }));
  const corners = drawn.filter((m) => m.corner);
  const straight = drawn.filter((m) => !m.corner);
  const rooms = corners.length ? corners.map((m, k) => (k ? [m] : [m, ...straight])) : [straight];

  const grupi: Grupa[] = [];
  let [right, top, bottom] = [0, Infinity, -Infinity];
  rooms.forEach((room, k) => {
    const [w, d, h] = [room.reduce((sum, m) => sum + m.w, 0), Math.max(...room.map((m) => m.d)), Math.max(...room.map((m) => m.h))];
    // Най-лявата точка на стаята е ъгълът ѝ (0, d)
    const x0 = right + (k ? GAP : 0) - iso([0, d, 0])[0];
    grupi.push({ koya: `soba-${k}`, x: x0, y: 0, parcheta: [{ klyuch: 'staya', svg: shell(w, d, h, room[0]!.otvor) }] });
    let along = 0;
    for (const { i, w: own, parcheta } of room) {
      const [dx, dy] = iso([along, 0, 0]);
      grupi.push({ koya: i, x: x0 + dx, y: dy, parcheta });
      along += own;
    }
    right = x0 + iso([w, 0, 0])[0];
    top = Math.min(top, -h);
    bottom = Math.max(bottom, iso([w, d, 0])[1]);
  });
  const H = bottom - top;
  const shirina = Math.max(MIN_VIEW, right * 1.08, H * 1.08 * LIST);
  return { grupi, shirina, viewBox: [(right - shirina) / 2, top + (H - shirina / LIST) / 2, shirina, shirina / LIST].map(n).join(' ') };
}

/**
 * Готовият чертеж като SVG, за страниците от сървъра. В браузъра парчетата се сменят едно по едно (scripts/nachertayte.ts).
 * stapka: през колко милисекунди се изчертава следващото парче. Без нея чертежът е готов веднага.
 */
export function sketchMarkup({ grupi }: Risunak, stapka = 0): string {
  let red = 0;
  const piece = ({ svg }: Parche) => (stapka ? `<g class="nov" style="--red:${red++ * stapka}ms">${svg}</g>` : svg);
  return grupi.map((g) => `<g data-aktivna transform="translate(${n(g.x)} ${n(g.y)})">${g.parcheta.map(piece).join('')}</g>`).join('');
}

/** Какво се побира в тези размери, преброено от самия чертеж. Празно за мебелите, при които броят не казва нищо. */
export function countPieces(mebel: Pick<Skitsa, 'forma' | 'razmeri'>): string {
  const names = drawPiece(mebel).parcheta.map((p) => p.klyuch);
  const count = (pattern: RegExp) => names.filter((name) => pattern.test(name)).length;
  const many = (value: number, one: string, more: string) => `${value} ${value === 1 ? one : more}`;
  if (FORMI[mebel.forma].mebel === 'garderob') return `Побират се около ${many(count(/-krilo-/), 'висока вратичка', 'високи вратички')}`;
  if (FORMI[mebel.forma].mebel !== 'kuhnya') return '';
  // Ъгълът е начертан от две части: долу е закрит (99), а горе е един шкаф (-1 на двете стени)
  const lower = count(/-dolen-(?!99)/);
  const upper = count(/-goren-/) - (names.includes('lred-goren--1') ? 1 : 0);
  return `Побират се около ${many(lower, 'долен', 'долни')} и ${many(upper, 'горен', 'горни')} шкафа${count(/-kolona/) ? ' и един висок' : ''}`;
}

const line = (d: string, klas?: string) => `<path pathLength="1"${klas ? ` class="${klas}"` : ''} d="${d}"/>`;
const thin = (d: string) => line(d, 'linii');

/** Подът и двете стени отзад. Прозорецът или вратата са на лявата стена. */
function shell(w: number, d: number, h: number, otvor?: Otvor): string {
  const planks = Array.from({ length: Math.ceil(d / 40) - 1 }, (_, i) => path([[0, (i + 1) * 40, 0], [w, (i + 1) * 40, 0]], false)).join('');
  const walls = line(path([[0, 0, 0], [w, 0, 0], [w, d, 0], [0, d, 0]]), 'pod') + line(planks, 'linii daski')
    + line(path([[0, 0, 0], [w, 0, 0], [w, 0, h], [0, 0, h]]), 'linii stena-staya') + line(path([[0, 0, 0], [0, d, 0], [0, d, h], [0, 0, h]]), 'linii stena-staya');
  if (!otvor) return walls;
  const { ot, do: to, z0, z1 } = otvor;
  const frame = (m: number) => path([[0, ot + m, z0 + (z0 ? m : 0)], [0, to - m, z0 + (z0 ? m : 0)], [0, to - m, z1 - m], [0, ot + m, z1 - m]]);
  const mid = (ot + to) / 2;
  // От пода започва врата с дръжка, иначе е прозорец с две крила
  return walls + thin(frame(0)) + thin(frame(5)) + thin(path(z0 ? [[0, mid, z0 + 5], [0, mid, z1 - 5]] : [[0, ot + 12, 95], [0, ot + 24, 95]], false));
}

function drawPiece({ forma, razmeri }: Pick<Skitsa, 'forma' | 'razmeri'>): Mebel {
  const parcheta: Parche[] = [];
  /** Колко място заема в стаята: по дългата стена, навътре и до тавана */
  let place: Omit<Mebel, 'parcheta'> = { w: 0, d: 0, h: 0 };
  const room = (w: number, d: number, h: number, otvor?: Otvor) => { place = { w, d, h, otvor }; };
  const add = (klyuch: string, svg: string) => parcheta.push({ klyuch, svg });
  /** Лице, което получава десена. Наклонът на шарката е различен за трите посоки, затова посоката е в класа. */
  const face = (d: string, side: 'x' | 'y' | 'z', zone: Zone) => (zone === null ? line(d) : `<path pathLength="1" class="litse-${side} zona-${zone}" d="${d}"/>`) + (side === 'x' ? `<path class="syanka" d="${d}"/>` : '');
  const text = (p: P3, value: number, dx: number, dy: number, anchor: string) => { const [x, y] = iso(p); return `<text x="${n(x + dx)}" y="${n(y + dy)}" text-anchor="${anchor}">${value}</text>`; };

  /** Ред шкафове, който гледа към нас (y) или надясно (x) */
  function run(name: string, at: At, front: 'x' | 'y') {
    const other = front === 'y' ? 'x' : 'y';
    const solid = (u0: number, u1: number, d0: number, d1: number, z0: number, z1: number) => {
      const [a, b] = [at(u0, d0, z0), at(u1, d1, z1)];
      return box(a[0], b[0], a[1], b[1], z0, z1);
    };
    const quad = (u0: number, u1: number, d: number, z0: number, z1: number) => path([at(u0, d, z0), at(u1, d, z0), at(u1, d, z1), at(u0, d, z1)]);
    const seg = (u0: number, z0: number, u1: number, z1: number, d: number) => thin(path([at(u0, d, z0), at(u1, d, z1)], false));
    /** Кутия с десен от всички видими страни: плот, рафт, страница */
    const slab = (u0: number, u1: number, d0: number, d1: number, z0: number, z1: number, zone: Zone) => {
      const [top, yFace, xFace] = solid(u0, u1, d0, d1, z0, z1) as [string, string, string];
      return face(top, 'z', zone) + face(yFace, 'y', zone) + face(xFace, 'x', zone);
    };
    /** Корпусът: горе, лице и страница. Страницата е с десена, лицето се закрива от вратичките. */
    const body = (u0: number, u1: number, d: number, z0: number, z1: number, zone: Zone) => {
      const [top, yFace, xFace] = solid(u0, u1, 0, d, z0, z1) as [string, string, string];
      return line(top) + (front === 'y' ? line(yFace) + face(xFace, other, zone) : line(xFace) + face(yFace, other, zone));
    };
    const door = (u0: number, u1: number, d: number, z0: number, z1: number, zone: Zone) => face(quad(u0 + 0.8, u1 - 0.8, d, z0 + 0.8, z1 - 0.8), front, zone);

    return {
      slab, body, door, quad, seg,
      lower(i: number, u: number, w: number, kind: Kind, d = DEPTH) {
        const mid = u + w / 2;
        let svg = body(u, u + w, d, 0, BODY, 0);
        if (kind === 'vrata') {
          const grip = i % 2 ? u + 6 : u + w - 6;
          svg += door(u, u + w, d, PLINTH, BODY, 0) + seg(grip, 60, grip, 78, d);
        } else if (kind === 'chekmedzheta') {
          for (const [z0, z1] of [[PLINTH, 36], [36, 62], [62, BODY]] as const) svg += door(u, u + w, d, z0, z1, 0) + seg(mid - w / 6, z1 - 7, mid + w / 6, z1 - 7, d);
        } else if (kind === 'grab') {
          svg += door(u, u + w, d, 0, BODY, 0);
        } else {
          svg += door(u, u + w, d, PLINTH, 22, 0) + line(quad(u + 1, u + w - 1, d, 23, BODY - 1), 'ured') + line(quad(u + 8, u + w - 8, d, 30, 64), 'staklo') + seg(u + 9, 71, u + w - 9, 71, d);
        }
        add(`${name}-dolen-${i}`, svg);
      },
      upper(i: number, u: number, w: number, from = u) {
        const grip = i % 2 ? from + 5 : u + w - 5;
        add(`${name}-goren-${i}`, body(u, u + w, UPPER_DEPTH, ...UPPER, 1) + door(from, u + w, UPPER_DEPTH, ...UPPER, 1) + seg(grip, UPPER[0] + 5, grip, UPPER[0] + 19, UPPER_DEPTH));
      },
      column(u: number) {
        const w = 60;
        add(`${name}-kolona`, body(u, u + w, DEPTH, 0, UPPER[1], 0) + door(u, u + w, DEPTH, PLINTH, 88, 0) + door(u, u + w, DEPTH, 88, UPPER[1], 0) + seg(u + 7, 62, u + 7, 82, DEPTH) + seg(u + 7, 96, u + 7, 126, DEPTH));
      },
      top(u0: number, u1: number, d0 = 0, d1 = DEPTH + 2) { add(`${name}-plot`, slab(u0, u1, d0, d1, BODY, TOP, 2)); },
      sink(u: number) {
        const basin = (m: number) => path([at(u - 25 + m, 14 + m, TOP), at(u + 25 - m, 14 + m, TOP), at(u + 25 - m, 48 - m, TOP), at(u - 25 + m, 48 - m, TOP)]);
        add(`${name}-mivka`, line(basin(0)) + line(basin(4)) + thin(path([at(u, 8, TOP), at(u, 8, TOP + 24), at(u, 24, TOP + 24), at(u, 24, TOP + 18)], false)));
      },
      hob(u: number) {
        const ring = (cu: number, cd: number, r: number) => path(Array.from({ length: 14 }, (_, k): P3 => at(cu + Math.cos((k / 7) * Math.PI) * r, cd + Math.sin((k / 7) * Math.PI) * r, TOP)));
        add(`${name}-kotlon`, line(path([at(u + 4, 8, TOP), at(u + 56, 8, TOP), at(u + 56, 52, TOP), at(u + 4, 52, TOP)])) + [[18, 20, 6], [42, 20, 8], [18, 40, 8], [42, 40, 6]].map(([a, b, r]) => thin(ring(u + a!, b!, r!))).join(''));
      },
    };
  }

  /** Подрежда шкафовете в ред. Мивката е върху достатъчно широк шкаф или върху два по-тесни. */
  function fill(r: ReturnType<typeof run>, from: number, length: number, { oven = false, sink = false } = {}) {
    const widths = cabinetWidths(length);
    const count = widths.length;
    const withOven = oven && widths[0] === 60;
    let basin = -1;
    if (sink) {
      basin = count <= 4 ? Math.min(count - 1, withOven ? 1 : 0) : Math.floor(count / 2);
      if (widths[basin]! < 45 && basin === count - 1) basin--;
    }
    let u = from;
    let sinkAt = 0;
    widths.forEach((w, i) => {
      const drawers = i !== basin && !(basin >= 0 && i === basin + 1 && w < 45) && w >= 45 && i % 3 === (basin === 1 ? 2 : 1);
      r.lower(i, u, w, i === 0 && withOven ? 'furna' : drawers ? 'chekmedzheta' : 'vrata');
      if (i === basin) sinkAt = w < 45 ? u + w : u + w / 2;
      u += w;
    });
    return () => {
      if (withOven) r.hob(from);
      if (sink) r.sink(sinkAt);
      let at = from;
      widths.forEach((w, i) => { r.upper(i, at, w); at += w; });
    };
  }

  /** Размерна линия с числото до нея */
  function measure(klyuch: string, a: P3, b: P3, value: number, dx: number, dy: number, anchor: 'start' | 'middle' | 'end') {
    add(`merka-${klyuch}`, line(size(a, b), 'linii merka-l') + text([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], value, dx, dy, anchor));
  }

  const back = run('gred', (u, d, z) => [u, d, z], 'y');
  const left = run('lred', (u, d, z) => [d, u, z], 'x');
  const HIGH = UPPER[1] + 20;
  const WALL = 260;
  /** Ъгълът на двата реда е зает, затова всеки започва след дълбочината на другия */
  const corner = (length: number) => {
    const done = fill(left, DEPTH, length - DEPTH);
    left.top(0, length);
    return () => { left.upper(-1, UPPER_DEPTH, DEPTH - UPPER_DEPTH); done(); };
  };

  if (forma === 'prava' || forma === 'ostrov') {
    const [a, island] = razmeri as [number, number?];
    const depth = island ? DEPTH + AISLE + ISLAND_DEPTH + 60 : 190;
    room(a + 30, depth, WALL, { ot: 85, do: Math.min(depth - 20, 185), z0: 90, z1: 210 });
    const start = a >= 210 ? 60 : 0;
    if (start) back.column(0);
    const done = fill(back, start, a - start, { oven: true, sink: true });
    back.top(start, a);
    done();
    measure('a', [0, 0, HIGH], [a, 0, HIGH], a, 10, -8, 'start');
    if (island) {
      const [x, y] = [(a - island) / 2, DEPTH + AISLE];
      const mid = run('ostrov', (u, d, z) => [x + u, y + d, z], 'y');
      let u = 0;
      cabinetWidths(island).forEach((w, i) => { mid.lower(i, u, w, i % 2 ? 'chekmedzheta' : 'vrata', ISLAND_DEPTH); u += w; });
      mid.top(-3, island + 3, -3, ISLAND_DEPTH + 3);
      const front = y + ISLAND_DEPTH + 26;
      measure('ostrov', [x, front, 0], [x + island, front, 0], island, -10, 24, 'end');
    }
  } else if (forma === 'uglova' || forma === 'p') {
    const [a, b, c] = forma === 'uglova' ? [razmeri[0]!, razmeri[1]!, 0] : [razmeri[1]!, razmeri[0]!, razmeri[2]!];
    const column = !c && a >= 300 ? 60 : 0;
    room(a + (c ? 60 : 30), Math.max(b, c) + 40, WALL);
    const right = c ? DEPTH : column;
    const doneBack = fill(back, DEPTH, a - DEPTH - right, { oven: true, sink: true });
    if (c) back.lower(99, a - DEPTH, DEPTH, 'grab');
    back.top(0, a - column);
    const doneLeft = corner(b);
    back.upper(-1, 0, DEPTH, UPPER_DEPTH);
    doneBack();
    if (c) back.upper(99, a - DEPTH, DEPTH);
    doneLeft();
    if (column) back.column(a - 60);
    if (c) {
      // Дясната страна се вижда откъм гърба: стената там е свалена, за да се вижда кухнята
      const arm = run('dred', (u, d, z) => [a - DEPTH + d, u, z], 'x');
      let u = DEPTH;
      cabinetWidths(c - DEPTH).forEach((w, i) => { arm.lower(i, u, w, 'grab'); u += w; });
      arm.top(DEPTH, c, -2, DEPTH);
      measure('c', [a + 24, 0, 0], [a + 24, c, 0], c, 10, 22, 'start');
    }
    measure('a', [0, 0, HIGH], [a, 0, HIGH], a, 10, -8, 'start');
    measure('b', [0, 0, HIGH], [0, b, HIGH], b, -10, -8, 'end');
  }

  if (FORMI[forma].mebel === 'garderob') {
    const corner = forma === 'garderob-uglov';
    const [a, b, h] = corner ? (razmeri as [number, number, number]) : [razmeri[0]!, 0, razmeri[1]!];
    room(a + 75, Math.max(corner ? b + 40 : 0, 180), h + 25, corner ? undefined : { ot: 80, do: 165, z0: 0, z1: 205 });
    const nisha = forma === 'garderob-nisha' ? Math.min(100, Math.max(80, Math.round(a / 3))) : 0;
    wardrobe(back, corner ? DEPTH : 0, a - (corner ? DEPTH : 0), h, nisha);
    if (corner) {
      // Ъгълът е на късата страна: тя стига до стената, а дългата започва след нея
      add('lred-agal', left.slab(0, DEPTH, 0, DEPTH, 0, h, 1));
      wardrobe(left, DEPTH, b - DEPTH, h);
      measure('b', [0, 0, h + 12], [0, b, h + 12], b, -10, -8, 'end');
    }
    measure('a', [0, 0, h + 12], [a, 0, h + 12], a, 10, -8, 'start');
    measure('h', [a + 10, 0, 0], [a + 10, 0, h], h, 9, 4, 'start');
  } else if (FORMI[forma].mebel === 'tv') {
    const [a] = razmeri as [number];
    room(a + 40, 190, WALL, { ot: 70, do: 165, z0: 85, z1: 215 });
    tvUnit(a, forma !== 'tv-shkaf', forma === 'tv-letvi');
    measure('a', [0, 0, HIGH + 8], [a, 0, HIGH + 8], a, 10, -8, 'start');
  } else if (forma === 'detska-raftove') {
    const [a] = razmeri as [number];
    room(a + 40, 190, WALL, { ot: 70, do: 165, z0: 85, z1: 215 });
    desk(back, 0, a);
    const shelves = Math.max(1, Math.round(a / 120));
    for (const [i, z] of [135, 170].entries()) for (let k = 0; k < shelves; k++) {
      const u = (a / shelves) * k;
      add(`raft-${i}-${k}`, back.slab(u + 4, u + a / shelves - 4 - (i === (k % 2) ? 30 : 0), 0, 25, z, z + 3, 1));
    }
    measure('a', [0, 0, HIGH], [a, 0, HIGH], a, 10, -8, 'start');
  } else if (forma === 'detska-byuro' || forma === 'detska-leglo') {
    const [a, b] = razmeri as [number, number];
    const h = 240;
    const withBed = forma === 'detska-leglo';
    const start = withBed ? BED + 10 : DEPTH;
    room(a + 40, (withBed ? b + 10 : b) + 40, WALL, withBed ? { ot: 60, do: 170, z0: 110, z1: 215 } : { ot: 80, do: Math.min(b - 10, 210), z0: 95, z1: 215 });
    if (withBed) {
      wardrobe(back, start, a - start, h);
      bed(b);
      measure('b', [BED + 14, 10 + b, 0], [BED + 14, 10, 0], b, 8, 14, 'start');
    } else {
      wardrobe(back, start, a - start, h);
      // Плотът минава и през ъгъла, до самия гардероб
      desk(left, 0, b);
      measure('b', [0, 0, HIGH + 10], [0, b, HIGH + 10], b, -10, -8, 'end');
    }
    measure('a', [0, 0, h + 8], [a, 0, h + 8], a, 10, -8, 'start');
  }
  return { ...place, parcheta };

  /** Гардероб до тавана: високи вратички, а над 220 см и горен ред. nisha е ширината на отворената част с пейка. */
  function wardrobe(r: ReturnType<typeof run>, from: number, length: number, h: number, nisha = 0) {
    const name = r === back ? 'gred' : 'lred';
    const split = h >= 220 ? h - 45 : h;
    const sides = nisha ? [(length - nisha) / 2, (length - nisha) / 2] : [length];
    add(`${name}-korpus`, r.body(from, from + length, DEPTH, 0, h, 1));
    let u = from;
    let i = 0;
    const doors = (w0: number) => {
      for (const w of cabinetWidths(w0)) {
        const grip = i % 2 ? u + 5 : u + w - 5;
        const svg = r.door(u, u + w, DEPTH, 7, split, 0) + r.seg(grip, 88, grip, 124, DEPTH)
          + (split < h ? r.door(u, u + w, DEPTH, split, h, 0) + r.seg(grip, split + 6, grip, split + 18, DEPTH) : '');
        add(`${name}-krilo-${i++}`, svg);
        u += w;
      }
    };
    doors(sides[0]!);
    if (!nisha) return;
    const [n0, n1] = [u, u + nisha];
    // Вътрешността се вижда през отвора: гръб, лява страница и дъно, после пейката и рафтът
    let svg = face(r.quad(n0, n1, DEPTH, 45, split), 'y', null) + r.door(n0, n1, DEPTH, 7, 42, 0) + line(r.quad(n0 + 3, n1 - 3, DEPTH, 48, split - 3), 'zona-1 litse-y')
      + thin(path([[n0 + 3, DEPTH, split - 38], [n1 - 3, DEPTH, split - 38]], false)) + thin(path([[n0 + 3, DEPTH, split - 42], [n1 - 3, DEPTH, split - 42]], false))
      + face(r.quad(n0 + 1, n1 - 1, DEPTH, 42, 48), 'y', 1);
    for (let k = 1; k <= 4; k++) { const x = n0 + (nisha * k) / 5; svg += thin(path([[x, DEPTH, split - 62], [x, DEPTH, split - 72], [x + 3, DEPTH, split - 70]], false)); }
    if (split < h) svg += r.door(n0, n1, DEPTH, split, h, 0);
    add(`${name}-nisha`, svg);
    u = n1;
    doors(sides[1]!);
  }

  function tvUnit(a: number, shelves: boolean, slats: boolean) {
    const D = 42;
    const tower = shelves ? 40 : 0;
    const top = 225;
    const wall = a - tower;
    if (slats) {
      const count = Math.floor(wall / 9);
      const step = wall / count;
      add('letvi', back.slab(0, wall, 0, 3, 48, top, 1) + thin(Array.from({ length: count - 1 }, (_, i) => path([[(i + 1) * step, 3, 48], [(i + 1) * step, 3, top]], false)).join('')));
    }
    // Рафтовете са по-напред от стената и закриват последните 22 см до тях
    const free = shelves ? wall - 22 : wall;
    const tv = Math.min(145, free - 20);
    const [x0, z0] = [(free - tv) / 2, 82];
    add('televizor', slabPlain(x0, x0 + tv, 3, 8, z0, z0 + tv * 0.57));
    if (shelves) {
      let svg = back.slab(wall, a, 0, 30, 48, top, 1);
      const cells = 5;
      for (let i = 0; i < cells; i++) {
        const [c0, c1] = [48 + ((top - 48) * i) / cells + 2, 48 + ((top - 48) * (i + 1)) / cells - 2];
        svg += line(back.quad(wall + 3, a - 3, 30, c0, c1), 'otvor') + thin(path([[wall + 3, 30, c0], [wall + 13, 30, c0 + 9], [wall + 13, 30, c1]], false)) + thin(path([[wall + 13, 30, c0 + 9], [a - 3, 30, c0 + 9]], false));
      }
      add('raftove', svg);
    }
    const count = Math.max(2, Math.round(a / 80));
    const w = a / count;
    let svg = back.slab(0, a, 0, D, 16, 45, 0);
    for (let i = 0; i < count; i++) svg += back.door(i * w, (i + 1) * w, D, 16, 45, 0);
    add('shkaf', svg);
    add('plot', back.slab(0, a, 0, D + 1, 45, 48, 1));
  }
  /** Телевизорът е уред и не взима цвят от избора. */
  function slabPlain(u0: number, u1: number, d0: number, d1: number, z0: number, z1: number) {
    const [top, yFace, xFace] = box(u0, u1, d0, d1, z0, z1) as [string, string, string];
    return line(top, 'ured') + line(yFace, 'staklo') + line(xFace, 'ured');
  }

  /** Бюро с плот, страница и шкафче с чекмеджета в края */
  function desk(r: ReturnType<typeof run>, from: number, length: number) {
    const D = 60;
    const end = from + length;
    const drawers = 45;
    add('byuro-strana', r.slab(from, from + 4, 4, D - 4, 0, 72, 1));
    let svg = r.body(end - drawers, end, D - 4, 0, 72, 0);
    for (const [z0, z1] of [[5, 28], [28, 50], [50, 72]] as const) svg += r.door(end - drawers, end, D - 4, z0, z1, 0) + r.seg(end - drawers / 2 - 7, z1 - 5, end - drawers / 2 + 7, z1 - 5, D - 4);
    add('byuro-chekmedzheta', svg);
    add('byuro-plot', r.slab(from, end, 0, D, 72, 76, 1));
  }
  function bed(length: number) {
    const [y0, y1] = [10, 10 + length];
    add('leglo-tabla', left.slab(y0 - 6, y0, 0, BED, 0, 95, 1));
    let svg = left.slab(y0, y1, 0, BED, 0, 34, 0);
    const half = length / 2;
    for (const u of [y0, y0 + half]) svg += left.door(u, u + half, BED, 5, 31, 0) + left.seg(u + half / 2 - 9, 25, u + half / 2 + 9, 25, BED);
    add('leglo', svg);
    add('leglo-matrak', box(3, BED - 3, y0 + 1, y1 - 3, 34, 52).map((d) => line(d)).join('') + box(12, BED - 12, y0 + 6, y0 + 42, 52, 61).map((d) => line(d)).join(''));
  }
}
