/** Врата на панти в изометрия. Ползва се и при сглобяването на страницата, и в браузъра. */
/** [панта x, ширина, посока на вратата от пантата, y, долу, горе, ъгъл при отваряне в градуси] */
export type Vrata = [hx: number, w: number, dir: 1 | -1, y: number, z0: number, z1: number, max: number];

const C = Math.cos(Math.PI / 6);
const at = (x: number, y: number, z: number) => `${((x - y) * C).toFixed(1)} ${((x + y) / 2 - z).toFixed(1)}`;

/** open от 0 (затворена) до 1 (отворена) */
export function doorPath([hx, w, dir, y, z0, z1, max]: Vrata, open: number): string {
  const a = (open * max * Math.PI) / 180;
  const point = (r: number, z: number) => at(hx + dir * w * r * Math.cos(a), y + w * r * Math.sin(a), z);
  const mid = (z0 + z1) / 2;
  const grip = Math.min(12, (z1 - z0) / 5);
  return `M${point(0, z0)}L${point(1, z0)}L${point(1, z1)}L${point(0, z1)}ZM${point(0.88, mid - grip)}L${point(0.88, mid + grip)}`;
}
