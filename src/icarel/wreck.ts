import { project, type Point } from './map.ts';

type Context = CanvasRenderingContext2D;

// A pointed bow at negative Y, a square stern, and a breach on the +X side.
// Each station records longitudinal position, half-beam and gunwale height.
const stations = [
  [-1.46, 0, .88], [-1.15, .29, .75], [-.72, .46, .65], [-.28, .53, .62],
  [.14, .55, .61], [.53, .54, .62], [.98, .47, .66], [1.32, .39, .74],
];

export function hullPoint(index: number, side: number, fraction: number, angle: number) {
  const [y, width, height] = stations[index];
  return project({ x: side * width * (.64 + .36 * fraction), y }, height * fraction, angle);
}

export function drawWreck(ctx: Context, angle: number, fade: boolean) {
  const near = angle === 0 || angle === 1 ? 1 : -1;
  const sternNear = angle === 0 || angle === 3;
  const last = stations.length - 1;
  const at = (i: number, side: number, height: number) => hullPoint(i, side, height, angle);
  function line(color: string, width: number, a: Point, b: Point) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  function board(color: string, a: Point, b: Point, c: Point, d: Point) {
    ctx.beginPath();
    for (const point of [a, b, c, d]) ctx.lineTo(point.x, point.y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#351827';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  function rail(a: Point, b: Point) {
    line('#401b28', 5, a, b);
    line('#b4582d', 3, a, b);
    line('#ffc96c', 1.5, { x: a.x, y: a.y - 1 }, { x: b.x, y: b.y - 1 });
  }
  function transom() {
    for (let j = 0; j < 4; j++) {
      const row = j / 4;
      board(j === 2 ? '#237988' : '#a14c2b', at(last, -1, row), at(last, 1, row),
        at(last, 1, row + .25), at(last, -1, row + .25));
    }
    rail(at(last, -1, 1), at(last, 1, 1));
  }
  function hull(side: number) {
    for (let k = 0; k < last; k++) {
      const i = sternNear ? k : last - 1 - k;
      const breach = side === 1 && (i === 3 || i === 4);
      const paint = side === near ? ['#713431','#187080','#259b99','#c86a32']
        : ['#51232b','#70342c','#883d2a','#9d4c30'];
      for (let j = 0; j < (breach ? 1 : 4); j++) {
        const h = j / 4;
        const a = at(i, side, h), b = at(i + 1, side, h);
        const c = at(i + 1, side, h + .25), d = at(i, side, h + .25);
        board(paint[j], a, b, c, d);
        line(j === 2 ? '#55c8ad' : '#e1844088', 1, c, d);
      }
      if (!breach) rail(at(i, side, 1), at(i + 1, side, 1));
    }
  }
  ctx.save();
  ctx.lineJoin = 'round';
  if (fade) ctx.globalAlpha = .32;
  for (const [x, y, length] of [[.88,.5,.5],[1.08,-.14,.36],[.81,-.4,.28]]) {
    rail(project({ x, y }, 0, angle), project({ x: x + .08, y: y + length }, 0, angle));
  }
  for (let i = 0; i < last; i++) {
    board(i % 2 ? '#a15032' : '#7b382c', at(i, -1, 0), at(i + 1, -1, 0),
      at(i + 1, 1, 0), at(i, 1, 0));
  }
  if (!sternNear) transom();
  hull(-near);
  for (let i = 1; i < last; i++) {
    if (i === 4) continue;
    const foot = at(i, -near * .83, 0);
    rail(foot, at(i, -near, i === 3 ? 1.36 : 1.03));
    line('#54202a', 3, foot, at(i, near * .8, 0));
  }
  board('#da803b', at(1, -1, .77), at(2, -1, .77), at(2, 1, .77), at(1, 1, .77));
  rail(at(2, -1, .77), at(2, 1, .77));
  hull(near);
  if (sternNear) transom();
  for (const i of [last, 0]) rail(at(i, near, 0), at(i, near, 1.1));
  ctx.restore();
}
