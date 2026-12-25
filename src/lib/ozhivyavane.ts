/**
 * Чертеж, който моливът оцветява, докато стане снимка: общото между началния екран (components/hero/hero.ts)
 * и „Какво става, след като се обадите“ (nachalo/KamSnimka.astro).
 *
 * Кога моливът минава през всяка точка идва от картите в /hero/moliv-*.webp (прави ги `npm run hero`).
 */
/** Колко бързо се наситва един щрих (част от оцветяването). */
const SOFT = 0.045;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (v: number) => v * v * (3 - 2 * v);

export async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  await img.decode();
  return img;
}

export function context(width: number, height: number, readback = false): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', { willReadFrequently: readback })!;
}

/** Маска: къде моливът вече е минал при време t. */
export class Mask {
  private readonly times: Uint8Array;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly pixels: ImageData;
  constructor(map: HTMLImageElement) {
    const { naturalWidth: width, naturalHeight: height } = map;
    const read = context(width, height, true);
    read.drawImage(map, 0, 0);
    const { data } = read.getImageData(0, 0, width, height);
    this.times = new Uint8Array(width * height);
    for (let i = 0; i < this.times.length; i++) this.times[i] = data[i * 4]!;
    this.ctx = context(width, height);
    this.pixels = this.ctx.createImageData(width, height);
  }
  update(t: number): HTMLCanvasElement {
    const { data } = this.pixels;
    const { times } = this;
    const lookup = new Uint8ClampedArray(256);
    for (let v = 0; v < 255; v++) lookup[v] = 255 * smooth(clamp01((t * (1 + SOFT) - v / 255) / SOFT));
    for (let i = 0; i < times.length; i++) data[i * 4 + 3] = lookup[times[i]!]!;
    this.ctx.putImageData(this.pixels, 0, 0);
    return this.ctx.canvas;
  }
}

interface Picture {
  photo: HTMLImageElement;
  mask: Mask;
  /** Чертежът като картинка; докато го няма, снимката идва без линии */
  lines?: HTMLImageElement;
  /** 'multiply', когато стените на чертежа са плътни и бели: така не оставят следа върху снимката */
  blend?: GlobalCompositeOperation;
  /** Коя част от снимката се вижда, като дялове от нея: x, y, ширина, височина */
  crop?: [number, number, number, number];
}

/** Снимката се вижда само там, където моливът е минал; линиите на чертежа остават отгоре и накрая избледняват. */
export function colourIn(out: CanvasRenderingContext2D, layer: CanvasRenderingContext2D, t: number, { photo, mask, lines, blend = 'source-over', crop = [0, 0, 1, 1] }: Picture): void {
  const { width: w, height: h } = out.canvas;
  const { naturalWidth: pw, naturalHeight: ph } = photo;
  layer.globalCompositeOperation = 'source-over';
  layer.clearRect(0, 0, w, h);
  layer.drawImage(photo, crop[0] * pw, crop[1] * ph, crop[2] * pw, crop[3] * ph, 0, 0, w, h);
  const ink = 1 - smooth(clamp01((t - 0.86) / 0.14));
  if (lines && ink > 0) {
    layer.globalAlpha = 0.7 * ink;
    layer.globalCompositeOperation = blend;
    layer.drawImage(lines, 0, 0, w, h);
    layer.globalAlpha = 1;
  }
  layer.globalCompositeOperation = 'destination-in';
  layer.drawImage(mask.update(t), 0, 0, w, h);
  out.clearRect(0, 0, w, h);
  out.drawImage(layer.canvas, 0, 0);
}

/** Подготвеният чертеж (SVG с точна големина в пиксели) като картинка. */
export async function rasterise(svg: SVGSVGElement): Promise<HTMLImageElement> {
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
  try { return await loadImage(url); } finally { URL.revokeObjectURL(url); }
}
