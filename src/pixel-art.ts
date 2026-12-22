export interface PixelRect { x: number; y: number; width: number; height: number; color: string }

/** Draw closed contours on an integer grid without browser antialiasing. */
export function pixelArt() {
  const pixels: PixelRect[] = [];
  function dot(color: string, x: number, y: number, width = 1, height = 1) {
    pixels.push({ color, x, y, width, height });
  }

  function line(color: string, ...points: number[]) {
    for (let i = 2; i < points.length; i += 2) {
      const x = points[i - 2], y = points[i - 1];
      const dx = points[i] - x, dy = points[i + 1] - y;
      const steps = Math.max(Math.abs(dx), Math.abs(dy));
      for (let j = 0; j <= steps; j++) {
        const t = steps ? j / steps : 0;
        dot(color, Math.round(x + dx * t), Math.round(y + dy * t));
      }
    }
  }

  function fill(color: string, ...points: number[]) {
    const heights = points.filter((_, i) => i % 2 === 1);
    const bottom = Math.max(...heights);
    for (let y = Math.min(...heights); y < bottom; y++) {
      // Pair edge crossings to fill even concave shapes such as locks of hair.
      const crossings: number[] = [];
      for (let i = 0; i < points.length; i += 2) {
        const next = (i + 2) % points.length;
        const x1 = points[i], y1 = points[i + 1];
        const x2 = points[next], y2 = points[next + 1];
        if ((y1 > y) !== (y2 > y)) crossings.push(Math.round(x1 + (y - y1) * (x2 - x1) / (y2 - y1)));
      }
      crossings.sort((a, b) => a - b);
      for (let i = 0; i < crossings.length; i += 2) {
        dot(color, crossings[i], y, crossings[i + 1] - crossings[i] + 1);
      }
    }
    line(color, ...points, points[0], points[1]);
  }

  return { pixels, dot, line, fill };
}

/** Mix a user-selected color with black or white for the sprite's fixed shading palette. */
export function shadeColor(color: string, amount: number): string {
  const valid = /^#[0-9a-f]{6}$/i.test(color) ? color : '#808080';
  const target = amount < 0 ? 0 : 255;
  const weight = Math.abs(amount);
  const channels = [1, 3, 5].map(index => {
    const channel = parseInt(valid.slice(index, index + 2), 16);
    return Math.round(channel + (target - channel) * weight).toString(16).padStart(2, '0');
  });
  return `#${channels.join('')}`;
}
