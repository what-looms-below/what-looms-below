import { moonView } from './geometry';

type Context = CanvasRenderingContext2D;

// The crescent is a vertical slab along world X, with a round, stationary
// pedestal. Bake the four projected faces and their stone edges only once.
export function monument(sheet: HTMLImageElement, angle: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 200;
  canvas.height = 240;
  const ctx = canvas.getContext('2d')!;
  const { right, down } = moonView(angle);
  const unit = sheet.width / 1254;
  ctx.translate(100, 210);
  ctx.drawImage(sheet, 896 * unit, 1054 * unit, 246 * unit, 154 * unit, -74, -83, 148, 83);
  ctx.fillStyle = '#d5b89f';
  ctx.beginPath();
  ctx.ellipse(0, -76, 35, 10, 0, 0, 2 * Math.PI);
  ctx.fill();
  for (let depth = -10; depth <= 10; depth++) {
    ctx.save();
    ctx.transform(right * .8, down * .4, 0, 1, -right * down * depth, -130 + depth * .5);
    ctx.filter = depth === 10 ? (down > 0 ? 'brightness(1.05)' : 'brightness(.92)') : 'brightness(.58)';
    ctx.drawImage(sheet, 925 * unit, 853 * unit, 207 * unit, 203 * unit, -52, -62, 115, 124);
    ctx.restore();
  }
  return canvas;
}

// Work in the priest's source pixels, relative to (900, 420) in fittings.png.
// Each sleeve turns about its shoulder. The beard, lectern and book stay still.
export function preach(ctx: Context, atlas: HTMLCanvasElement, rear: boolean, time: number,
  width: number, bottom: number, lit: boolean) {
  const [x, y, w, h] = rear ? [9, 462, 291, 345] : [5, 21, 282, 385];
  ctx.save();
  ctx.translate(-width / 2, bottom - width * h / w);
  ctx.scale(width / w, width / w);
  ctx.translate(-x, -y);
  const arms = rear ? [
    { x: 111, y: 565, path: 'M20 483 H94 L105 526 L124 565 L103 606 L74 591 L69 550 L20 529 Z' },
    { x: 216, y: 582, path: 'M215 540 L243 541 L250 507 L300 506 V568 L248 568 L226 619 L206 609 Z' },
  ] : [
    { x: 101, y: 163, path: 'M10 105 L62 105 L74 131 L105 148 L113 190 L74 221 L43 211 L38 156 L10 146 Z' },
    { x: 199, y: 134, path: 'M188 112 L216 97 L216 62 L280 62 V123 L230 136 L222 159 L190 163 Z' },
  ];
  if (lit) {
    ctx.shadowColor = '#ffeb76';
    ctx.shadowBlur = 10;
    ctx.filter = 'brightness(1.18)';
  }
  const body = new Path2D();
  body.rect(x, y, w, h);
  const paths = arms.map(arm => new Path2D(arm.path));
  paths.forEach(path => body.addPath(path));
  ctx.save();
  ctx.clip(body, 'evenodd');
  ctx.drawImage(atlas, -900, -420);
  ctx.restore();
  arms.forEach((arm, i) => {
    const beat = time * 2.15 + i * 1.8;
    const lift = .27 * Math.sin(beat) + .09 * Math.sin(beat * 2.3);
    ctx.save();
    ctx.translate(arm.x, arm.y);
    ctx.rotate((i ? -1 : 1) * lift);
    ctx.translate(-arm.x, -arm.y);
    ctx.clip(paths[i]);
    ctx.drawImage(atlas, -900, -420);
    ctx.restore();
  });
  ctx.restore();
}
