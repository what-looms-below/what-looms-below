import type { Point } from '../icarel/map.ts';
import { fitCamera, navigate, projectTile, type Camera } from './camera.ts';
import type { Level } from './level.ts';

export function navigation(canvas: HTMLCanvasElement, refresh: () => void) {
  const hand = document.querySelector<HTMLButtonElement>('#hand')!;
  let dragging: { id: number; point: Point; start: Camera } | undefined;
  let panMode = false;
  let fitted = true;
  let camera: Camera;
  let minimum: Camera;
  let map: Level;
  let pending = false;

  function update(level: Level, angle?: number) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const resized = map?.width !== level.width || map.height !== level.height;
    if (resized || camera.angle !== angle || camera.width !== width || camera.height !== height) {
      minimum = fitCamera(level, { width, height }, angle);
      if (resized) fitted = true;
      camera = fitted ? minimum : { ...camera, angle, width, height, scale: Math.max(camera.scale, minimum.scale) };
    }
    map = level;
    return camera;
  }

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; refresh(); });
  }

  function point(event: MouseEvent) {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  function limit(next: Camera) {
    // Allow room around small maps, but keep the closest tile within reach.
    const nearest = {
      x: Math.max(0, Math.min(map.width - 1, next.center.x)),
      y: Math.max(0, Math.min(map.height - 1, next.center.y)),
    };
    const screen = projectTile(next, nearest);
    const margin = 44;
    camera = navigate(next, screen, {
      x: Math.max(margin, Math.min(next.width - margin, screen.x)),
      y: Math.max(margin, Math.min(next.height - margin, screen.y)),
    }, next.scale);
    fitted = false;
  }

  function zoom(factor: number, anchor = { x: camera.width / 2, y: camera.height / 2 }) {
    if (dragging) return;
    const scale = Math.min(128, camera.scale * factor);
    if (scale <= minimum.scale) {
      fitted = true;
      camera = minimum;
    } else limit(navigate(camera, anchor, anchor, scale));
    schedule();
  }

  function focus(center: Point, detail = false) {
    const detailScale = camera.angle === undefined ? Math.max(20, camera.width / 60) :
      Math.max(26, (camera.width / 2 + camera.height) / 32);
    const scale = detail ? Math.max(camera.scale, detailScale) : camera.scale;
    limit({ ...camera, center, scale });
  }

  function reveal(tile: Point) {
    const p = projectTile(camera, tile);
    if (p.x < 12 || p.y < 12 || p.x > camera.width - 12 || p.y > camera.height - 12) focus(tile);
  }

  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? camera.height : 1);
    zoom(Math.exp(-Math.max(-600, Math.min(600, delta)) * .002), point(event));
  }, { passive: false });
  canvas.oncontextmenu = event => event.preventDefault();
  hand.onclick = () => {
    panMode = !panMode;
    hand.setAttribute('aria-pressed', String(panMode));
    canvas.classList.toggle('hand', panMode);
    refresh();
  };
  document.getElementById('minus')!.onclick = () => zoom(1 / 1.4);
  document.getElementById('plus')!.onclick = () => zoom(1.4);
  document.getElementById('fit')!.onclick = () => zoom(0);

  function start(event: PointerEvent) {
    if (!event.isPrimary || (!panMode && event.button !== 1 && event.button !== 2)) return false;
    event.preventDefault();
    dragging = { id: event.pointerId, point: point(event), start: camera };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('dragging');
    return true;
  }

  function move(event: PointerEvent) {
    if (dragging?.id === event.pointerId) {
      limit(navigate(dragging.start, dragging.point, point(event), dragging.start.scale));
      schedule();
    }
    return !!dragging || panMode;
  }

  function stop(event: PointerEvent) {
    if (dragging?.id !== event.pointerId) return false;
    dragging = undefined;
    canvas.classList.remove('dragging');
    return true;
  }
  canvas.onlostpointercapture = stop;
  return { update, focus, reveal, point, start, move, stop, editing: () => !dragging && !panMode };
}
