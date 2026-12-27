// Project a regular icosahedron, with one triangular face square to the viewer at rest.
type Vertex = [number, number, number];
const phi = (1 + Math.sqrt(5)) / 2;
const vertices: Vertex[] = [];
for (const a of [-1, 1]) for (const b of [-phi, phi]) {
  vertices.push([0, a, b], [a, b, 0], [b, 0, a]);
}
const adjacent = (a: Vertex, b: Vertex) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 2.01;
const faces: number[][] = [];
for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) {
  if (adjacent(vertices[a], vertices[b]) && adjacent(vertices[a], vertices[c]) &&
      adjacent(vertices[b], vertices[c])) faces.push([a, b, c]);
}
function rotate(a: number, b: number, angle: number) {
  return [a * Math.cos(angle) - b * Math.sin(angle), a * Math.sin(angle) + b * Math.cos(angle)];
}

function paint(ctx: CanvasRenderingContext2D, result: number, progress: number) {
  const spin = (1 - progress) ** 2 * Math.PI;
  const points = vertices.map(([x, y, z]) => {
    // The (1,1,1) axis runs through the centers of opposite faces.
    let u = (x - y) / Math.sqrt(2);
    let v = (x + y - 2 * z) / Math.sqrt(6);
    let w = (x + y + z) / Math.sqrt(3);
    [u, w] = rotate(u, w, spin * 3);
    [v, w] = rotate(v, w, spin * 2);
    [u, v] = rotate(u, v, spin + Math.PI * .045);
    return { x: u * 51, y: v * 51, z: w };
  });
  ctx.resetTransform();
  ctx.clearRect(0, 0, 480, 480);
  ctx.translate(240, 240 - 45 * Math.abs(Math.sin(progress * Math.PI * 2)) * (1 - progress));
  ctx.scale(2, 2);
  faces.forEach(([a, b, c], i) => {
    const p = points[a], q = points[b], r = points[c];
    const z = (p.z + q.z + r.z) / 3;
    if (z <= 0) return;
    const x = (p.x + q.x + r.x) / 3, y = (p.y + q.y + r.y) / 3;
    const light = 16 + z * 14 - (x + y) * .1;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.lineTo(r.x, r.y);
    ctx.closePath();
    ctx.fillStyle = 'hsl(' + (result === 20 && progress === 1 ? 32 : 173) + ' 68% ' + light + '%)';
    ctx.fill();
    ctx.strokeStyle = '#ffe3a2';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.translate(x, y);
    const front = z > 1.5;
    if (!front) {
      ctx.rotate(Math.atan2(y, x));
      ctx.scale(z / 1.51, 1);
    }
    ctx.font = 'bold ' + (front ? 33 : 25) + 'px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff5ce';
    ctx.shadowColor = '#082f34';
    ctx.shadowBlur = 4;
    // The all-positive triangle is last in the vertex ordering.
    ctx.fillText(String((result + i) % 20 + 1), 0, 2);
    ctx.restore();
  });
}

export async function rollAnimation(panel: HTMLElement, die: number, caption: string, reduced: boolean, enemy: boolean) {
  panel.hidden = false;
  panel.querySelector('span')!.textContent = caption;
  const ctx = panel.querySelector('canvas')!.getContext('2d')!;
  const duration = reduced ? 0 : enemy ? 370 : 820;
  const start = performance.now();
  await new Promise<void>(resolve => {
    function frame(time: number) {
      const t = duration ? Math.min(1, Math.max(0, (time - start) / duration)) : 1;
      paint(ctx, die, t);
      if (t < 1) requestAnimationFrame(frame);
      else resolve();
    }
    frame(start);
  });
  await new Promise(resolve => window.setTimeout(resolve, enemy ? 300 : 550));
  panel.hidden = true;
}
