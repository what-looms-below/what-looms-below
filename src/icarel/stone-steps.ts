import type { Point } from './map.ts';

type Context = CanvasRenderingContext2D;

// One village tile is 28 plan pixels wide and has four 7px treads.
// Index wear by world step so individual cracks stay put during rotation.
export function stoneStep(ctx: Context, corners: Point[], row: number, column: number,
    edgeStart: boolean, edgeEnd: boolean, drop: number) {
  const [a,b,,d] = corners;
  const seed = row * 137 + column * 71;
  function sample(i: number) {
    const n = Math.sin(seed + i * 27.1) * 43758.54;
    return n - Math.floor(n);
  }
  function at(u: number, v: number, down = 0) {
    return {
      x: a.x + (b.x - a.x) * u / 7 + (d.x - a.x) * v / 28,
      y: a.y + (b.y - a.y) * u / 7 + (d.y - a.y) * v / 28 + down,
    };
  }
  function path(color: string, fill: boolean, ...points: Point[]) {
    ctx.beginPath();
    for (const point of points) ctx.lineTo(point.x, point.y);
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    } else {
      ctx.strokeStyle = color;
      ctx.stroke();
    }
  }
  function tuft(u: number, v: number, size: number) {
    const p = at(u,v);
    const x = Math.round(p.x), y = Math.round(p.y);
    ctx.fillStyle = '#465224';
    ctx.fillRect(x-3,y-1,7,2);
    const spread = sample(v + 73) < .4 ? 1 : 2;
    for (let i = -spread; i <= spread; i++) {
      const h = Math.round(size * (.35 + sample(v + i) * .85));
      ctx.fillStyle = i % 2 ? '#71932a' : '#50812a';
      ctx.fillRect(x+i,y-h,1,h);
      ctx.fillStyle = '#b7d63b';
      ctx.fillRect(x+i+Math.sign(i),y-h-1,1,2);
    }
  }
  const split = 9 + Math.floor(sample(0) * 11);
  const front = b.y > a.y;
  for (const [i, start, end] of [[0,0,split],[1,split,28]]) {
    const k = i * 17;
    const chip = .5 + sample(k+1) * 2;
    const mid = start + (end-start) * .56;
    const lip = 6.7 + sample(k+2) * .6;
    if (front) {
      const depth = drop + 1;
      path('#543731', true, at(7,start), at(7,end), at(7,end,depth), at(7,start,depth));
      path(sample(k+3) > .5 ? '#926453' : '#825249', true,
        at(7,start+1), at(7,end), at(7,end-1,depth-1), at(7,start+1,depth-1));
      path('#bc8664', false, at(7,start+1,1), at(7,mid,1));
    }
    const tone = ['#d3a379','#c7946e','#e1b78b','#d8af86'][Math.floor(sample(k+4)*4)];
    path(tone, true, at(.3,start+.4), at(.3,end-.5), at(lip-chip,end-.5),
      at(lip,end-chip), at(lip,mid+1), at(lip-.8,mid), at(lip,mid-1),
      at(lip,start+1), at(lip-1,start+.4));
    path('#ffda99', false, at(lip-.6,start+1), at(lip-.6,mid-1));
    path('#f5ca91', false, at(lip-.5,mid+1), at(lip-.5,end-chip));
    for (let j = 0; j < 5; j++) {
      const p = at(1 + sample(k+j+5)*4, start+1 + sample(k+j+10)*(end-start-2));
      ctx.fillStyle = j % 2 ? '#8b594683' : '#ffe3adbd';
      ctx.fillRect(Math.round(p.x),Math.round(p.y),1+j%2,1);
    }
    if (sample(k+15) < .38) {
      path('#6a433b', false, at(7,mid), at(5,mid-1), at(4,mid+1), at(2,mid+2));
      path('#895343', false, at(4,mid+1), at(4,mid+3));
    }
  }
  if (sample(45) < .26) tuft(3,split,3);
  for (const v of [0,28]) {
    if (!(v === 0 ? edgeStart : edgeEnd)) continue;
    const dir = v === 0 ? 1 : -1;
    const reach = 2 + sample(v+46)*4;
    path('#637729', true, at(0,v), at(1,v+dir*reach), at(5,v+dir*2), at(7,v));
    if (sample(47+v) < .56) tuft(2 + sample(v+48)*4,v+dir*2,5);
  }
}
