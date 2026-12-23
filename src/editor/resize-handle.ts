import type { Point } from '../icarel/map.ts';
import { resizeGrid } from './resize-grid.ts';

interface Size { width: number; height: number }
interface Layout extends Size {
  grid: ReturnType<typeof resizeGrid>;
  corner: Point;
}

export function resizeHandle(canvas: HTMLCanvasElement, edit: (size: Size, drag: boolean) => void) {
  const button = document.querySelector<HTMLButtonElement>('#corner')!;
  const guide = document.querySelector<HTMLElement>('#size-guide')!;
  const polygon = guide.querySelector('polygon')!;
  const label = guide.querySelector('span')!;
  let layout: Layout;
  let drag: { id: number; start: Point; layout: Layout } | undefined;
  let moved = false;

  function position(size: Size, corner: Point, angle: number | undefined, pixels: number) {
    const { width, height } = size;
    const x = canvas.offsetLeft + corner.x, y = canvas.offsetTop + corner.y;
    const scale = { x: pixels, y: pixels };
    const grid = resizeGrid(width, height, scale, angle);
    const direction = grid.offset(1, 1);
    const radians = Math.atan2(direction.y, direction.x);
    const gap = angle === undefined ? 9 : 18;
    button.style.left = x + gap * Math.cos(radians) + 'px';
    button.style.top = y + gap * Math.sin(radians) + 'px';
    button.style.cursor = angle === undefined ? 'nwse-resize' : 'move';
    button.querySelector('svg')!.style.transform = 'rotate(' + (radians - Math.PI / 4) + 'rad)';
    layout = { grid, width, height, corner };
  }

  function update(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.start.x, dy = event.clientY - drag.start.y;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
    const { grid, corner, width, height } = drag.layout;
    const size = grid.dimensions(dx, dy);
    const origin = grid.offset(-width, -height);
    const points = [grid.offset(0, 0), grid.offset(size.width, 0),
      grid.offset(size.width, size.height), grid.offset(0, size.height)];
    polygon.setAttribute('points', points.map(p =>
      [corner.x + origin.x + p.x, corner.y + origin.y + p.y].join(',')).join(' '));
    guide.hidden = false;
    label.textContent = 'X ' + size.width + ' × Y ' + size.height;
    label.style.left = Math.max(4, Math.min(innerWidth - label.offsetWidth - 8, event.clientX + 16)) + 'px';
    label.style.top = Math.max(4, Math.min(innerHeight - label.offsetHeight - 8, event.clientY - 48)) + 'px';
    button.style.translate = dx + 'px ' + dy + 'px';
    return size;
  }

  function reset() {
    guide.hidden = true;
    button.style.translate = '';
    drag = undefined;
  }
  button.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    moved = false;
    // Snapshot screen coordinates after any page scrolling.
    const box = canvas.getBoundingClientRect();
    const relative = layout.corner;
    const start = { x: event.clientX, y: event.clientY };
    drag = { id: event.pointerId, start, layout: { ...layout, corner: { x: box.left + relative.x, y: box.top + relative.y } } };
    button.setPointerCapture(event.pointerId);
  };
  button.onpointermove = update;
  button.onpointerup = event => {
    if (drag?.id !== event.pointerId) return;
    const size = update(event);
    reset();
    if (size && (size.width !== layout.width || size.height !== layout.height)) edit(size, true);
  };
  button.onlostpointercapture = reset;
  button.onpointercancel = reset;
  button.onkeydown = event => {
    if (event.key === 'Escape' && drag) {
      moved = true;
      button.releasePointerCapture(drag.id);
      reset();
    }
  };
  button.onclick = event => {
    if (!moved || event.detail === 0) edit(layout, false);
  };
  return position;
}
