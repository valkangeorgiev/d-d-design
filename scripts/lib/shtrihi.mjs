// Картата на молива: всяка точка пази кога моливът минава през нея (0–250). Чете я src/lib/ozhivyavane.ts.
// Браузърите помнят картинките от /hero/ цяла година: при промяна на карта сменете и името ѝ.
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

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

/**
 * parts: [точки, ъгъл на щриха в градуси, начало, край, разстояние между щрихите]. По-късната част закрива по-ранната.
 * wide: колко от първите части минават през целия кадър (таван, под). Те следват мебелите по ширина, а не щрих по щрих от единия ръб.
 * k: точки от снимката на точка от картата.
 */
export async function pencilMap({ width, height, k, parts, wide, file }) {
  const mw = Math.round(width / k);
  const mh = Math.round(height / k);
  const shaded = parts.map(([poly, angle, from, to, gap]) => {
    const a = (angle * Math.PI) / 180;
    const [cos, sin] = [Math.cos(a), Math.sin(a)];
    const us = poly.map(([x, y]) => x * cos + y * sin);
    const vs = poly.map(([x, y]) => y * cos - x * sin);
    return { poly, cos, sin, from, to, gap, u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs) };
  });
  const map = Buffer.alloc(mw * mh);
  for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) {
    const x = (i + 0.5) * k;
    const y = (j + 0.5) * k;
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
  const path = fileURLToPath(new URL(`../../public/hero/${file}`, import.meta.url));
  const { size } = await sharp(map, { raw: { width: mw, height: mh, channels: 1 } }).webp({ quality: 72, effort: 6 }).toFile(path);
  return `Карта ${mw}×${mh}, ${Math.round(size / 1024)} KB`;
}
