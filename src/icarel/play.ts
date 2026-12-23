import { compile, type Level } from '../editor/level';
import type { SpriteAppearance } from '../sprite';
import { stride, type Direction } from '../walk';
import { movement, project, start, views, walk } from './map';
import { createScene } from './scene';
import { bindMusic } from './music';
import './play.css';

const bindings: Record<string, string> = {
  arrowup: 'z', arrowleft: 'q', arrowdown: 's', arrowright: 'd',
  z: 'z', q: 'q', s: 's', d: 'd',
};

export async function play(root: HTMLElement, name: string, appearance: SpriteAppearance, level?: Level) {
  root.innerHTML = `<div class="icarel">
    <div class="village-title"><a href="./">← Character</a><h1>Icarel</h1>
      <div class="traveler-controls"><span id="traveler"></span><button id="music">Play music</button></div>
    </div>
    <div class="viewport">
      <canvas aria-label="Icarel market square. Walk with ZQSD or arrows. Rotate with A or E."></canvas>
      <p role="status">Loading Icarel…</p>
      <a class="music-credit" href="https://www.youtube.com/xdeviruchi" target="_blank" rel="noopener">Original music by Marllon Silva (xDeviruchi)</a>
    </div>
    <div class="toolbar">
      <div class="pad" aria-label="Walk">
        <button data-key="z" aria-label="Walk up">↑</button><button data-key="q" aria-label="Walk left">←</button>
        <button data-key="s" aria-label="Walk down">↓</button><button data-key="d" aria-label="Walk right">→</button>
      </div>
      <span class="walk-help">ZQSD / arrows &nbsp; Walk</span>
      <div class="rotation">
        <button id="prev" aria-label="Rotate left">↶ A</button>
        <output>Southwest</output>
        <button id="next-view" aria-label="Rotate right">E ↷</button>
      </div>
      <button id="grid" aria-pressed="false">Grid <small>G</small></button>
    </div>
  </div>`;
  root.querySelector('#traveler')!.textContent = name;
  const canvas = root.querySelector('canvas')!;
  const status = root.querySelector('p')!;
  const output = root.querySelector('output')!;
  const gridButton = root.querySelector('button#grid')!;
  const world = level && compile(level);
  if (level) {
    root.querySelector('h1')!.textContent = level.name;
    root.querySelector('a')!.removeAttribute('href');
    root.querySelector('a')!.textContent = 'Playtest';
    root.querySelector('#music')!.remove();
    root.querySelector('.music-credit')!.remove();
    canvas.setAttribute('aria-label', 'Playtest. Walk with arrows. Rotate with A or E.');
    status.textContent = 'Loading level…';
  }
  const startMusic = level ? () => {} : bindMusic(root.querySelector<HTMLButtonElement>('#music')!);
  canvas.addEventListener('click', startMusic);
  const loaded = await createScene(canvas, appearance, world).catch(error => {
    console.error(error);
    status.textContent = 'Could not load the village or hero artwork. Reload to try again.';
  });
  if (!loaded) return;
  const scene = loaded;
  status.hidden = true;
  let position = level?.spawn ?? start;
  let angle = 0;
  let grid = false;
  let facing = { x: 1, y: 1 };
  let elapsed = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const keys = new Map<string, string>();
  const draw = () => {
    const look = project(facing, 0, angle);
    const direction: Direction = Math.abs(look.x) > Math.abs(look.y) ?
      (look.x > 0 ? 'right' : 'left') : (look.y > 0 ? 'down' : 'up');
    const frame = elapsed && !reduced.matches ? 1 + Math.floor(elapsed * 10) % stride : 0;
    scene.draw(position, direction, frame, reduced.matches ? 0 : performance.now() / 1000);
  };
  new ResizeObserver(() => {
    const scale = Math.max(1, Math.min(canvas.clientWidth / 660, canvas.clientHeight / 400));
    canvas.width = Math.round(canvas.clientWidth / scale);
    canvas.height = Math.round(canvas.clientHeight / scale);
    draw();
  }).observe(canvas);

  function changeView(delta: number) {
    startMusic();
    angle = (angle + delta + 4) % 4;
    if (!delta) grid = !grid;
    gridButton.setAttribute('aria-pressed', String(grid));
    output.textContent = views[angle];
    scene.setView(angle, grid);
    draw();
  }
  root.querySelector('#prev')!.addEventListener('click', () => changeView(-1));
  root.querySelector('#next-view')!.addEventListener('click', () => changeView(1));
  gridButton.addEventListener('click', () => changeView(0));

  let last = 0;
  let pending = false;
  // Walking already repaints every frame. Idle scenery needs only 12 fps.
  let breeze: number | undefined;
  function syncMotion() {
    window.clearInterval(breeze);
    if (document.hidden) return;
    draw();
    if (!reduced.matches) breeze = window.setInterval(() => {
      if (!pending) draw();
    }, 1000 / 12);
  }
  reduced.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  syncMotion();
  function tick(time: number) {
    const dt = Math.min(.05, Math.max(0, time - last) / 1000);
    last = time;
    const held = new Set(keys.values());
    const x = Number(held.has('d')) - Number(held.has('q'));
    const y = Number(held.has('s')) - Number(held.has('z'));
    if (x || y) {
      facing = movement(x, y, angle);
      const next = walk(position, facing, dt * 3.8, world?.allowed);
      elapsed = next.x === position.x && next.y === position.y ? 0 : elapsed + dt;
      position = next;
    } else elapsed = 0;
    draw();
    pending = keys.size > 0;
    if (pending) requestAnimationFrame(tick);
  }
  function press(id: string, key: string) {
    startMusic();
    keys.set(id, key);
    if (!pending) {
      last = performance.now() - 16;
      pending = true;
      tick(last + 16);
    }
  }
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if (bindings[key]) {
      event.preventDefault();
      press(event.code, bindings[key]);
    } else if (!event.repeat && ['a', 'e', 'g'].includes(key)) {
      changeView(key === 'a' ? -1 : key === 'e' ? 1 : 0);
    }
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-key]')) {
    button.addEventListener('pointerdown', event => {
      button.setPointerCapture(event.pointerId);
      press(String(event.pointerId), button.dataset.key!);
    });
    button.addEventListener('lostpointercapture', event => keys.delete(String(event.pointerId)));
  }
}
