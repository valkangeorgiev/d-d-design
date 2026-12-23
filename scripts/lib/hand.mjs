// Общата „ръка“ за всички рисунки: еднакво трепване на молива навсякъде.
let seed = 7;
export const reseed = (n) => { seed = n; };
export const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
export const n1 = (v) => Math.round(v * 10) / 10;

/** Лека неравност на ръката: отсечката се дели на части, всяка се отмества малко, краищата се подават. */
export function handLine(points, { amp = 0.8, over = 3, step = 70 } = {}) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const [ux, uy] = [(x1 - x0) / len, (y1 - y0) / len];
    const parts = Math.max(1, Math.round(len / step));
    for (let k = i === 0 ? 0 : 1; k <= parts; k++) {
      const t = k / parts;
      const j = rnd() * amp;
      const o = i === 0 && k === 0 ? -over * (0.6 + rnd() * 0.4) : i === points.length - 2 && k === parts ? over * (0.6 + rnd() * 0.4) : 0;
      out.push([x0 + (x1 - x0) * t - uy * j + ux * o, y0 + (y1 - y0) * t + ux * j + uy * o]);
    }
  }
  if (out.length === 2) return `M${n1(out[0][0])} ${n1(out[0][1])}L${n1(out[1][0])} ${n1(out[1][1])}`;
  let d = `M${n1(out[0][0])} ${n1(out[0][1])}`;
  for (let i = 1; i < out.length - 1; i++) {
    const [x, y] = out[i];
    const [nx, ny] = out[i + 1];
    d += i === out.length - 2 ? `Q${n1(x)} ${n1(y)} ${n1(nx)} ${n1(ny)}` : `Q${n1(x)} ${n1(y)} ${n1((x + nx) / 2)} ${n1((y + ny) / 2)}`;
  }
  return d;
}
