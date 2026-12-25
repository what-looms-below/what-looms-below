import { beam, post } from './timber.ts';

type Context = CanvasRenderingContext2D;
type Fixture = 'lantern' | 'saws' | 'tools' | 'shells';

// Sheet coordinates are relative to the original 1254px workshop atlas.
const crops = {
  conch: [467, 435, 201, 111],
  spiral: [664, 483, 117, 65],
  scallop: [457, 620, 116, 84],
  star: [574, 617, 108, 88],
  nautilus: [684, 625, 112, 80],
  lantern: [938, 428, 212, 393],
  hammer: [120, 854, 192, 381],
  bar: [550, 849, 135, 390],
  saw: [952, 843, 168, 395],
};

export function fixture(ctx: Context, atlas: HTMLImageElement, side: number, kind: Fixture,
    center: number, available: number) {
  if (!atlas.width) return;
  const scale = atlas.width / 1254;
  function sprite(name: keyof typeof crops, x: number, y: number, w: number, h: number) {
    const [u,v,width,height] = crops[name];
    ctx.drawImage(atlas, u * scale, v * scale, width * scale, height * scale, x - w / 2, y, w, h);
  }
  ctx.save();
  ctx.translate(center, -48);
  ctx.imageSmoothingEnabled = true;
  if (kind === 'lantern') {
    // Undo the wall shear. The bracket extends into the room along its normal.
    ctx.transform(1, -side * .5, 0, 1, 0, 0);
    const hook = { x: -side * 19, y: -16 };
    const glow = ctx.createRadialGradient(hook.x, 6, 2, hook.x, 6, 43);
    glow.addColorStop(0, '#ffb339ed');
    glow.addColorStop(1, '#ff812000');
    ctx.fillStyle = glow;
    ctx.fillRect(hook.x - 43, -37, 86, 86);
    post(ctx, { x: 0, y: 4 }, 33, 5);
    beam(ctx, { x: 0, y: -5 }, { x: hook.x * .64, y: -20 }, 4);
    beam(ctx, { x: 0, y: -26 }, hook, 6);
    ctx.fillStyle = '#35172b';
    ctx.fillRect(hook.x - 1, hook.y, 3, 8);
    sprite('lantern', hook.x, hook.y + 5, 19, 35);
  } else if (kind === 'shells') {
    // In wall coordinates each pixel out from the wall moves one down
    // and one towards the room. Keep the shells upright on the plank tops.
    ctx.scale(Math.min(1, available / 68), 1);
    function shelf(y: number) {
      ctx.save();
      ctx.translate(0, y);
      ctx.fillStyle = '#35172b66';
      ctx.fillRect(-32, 3, 64, 12);
      for (const x of [-24, 24]) {
        beam(ctx, { x, y: 16 }, { x: x - side * 10, y: 12 }, 4);
        ctx.fillStyle = '#723124';
        ctx.fillRect(x - 2, 0, 5, 18);
      }
      ctx.save();
      ctx.transform(1, 0, -side, 1, 0, 0);
      ctx.fillStyle = '#421a2a';
      ctx.fillRect(-32, 0, 64, 13);
      ctx.fillStyle = '#d87632';
      ctx.fillRect(-31, 1, 62, 11);
      ctx.fillStyle = '#ffa84a';
      ctx.fillRect(-31, 7, 62, 4);
      ctx.fillStyle = '#873722';
      ctx.fillRect(-31, 6, 62, 1);
      ctx.restore();
      beam(ctx, { x: 32 * side, y: 1 }, { x: 20 * side, y: 13 }, 4);
      beam(ctx, { x: -32 - side * 12, y: 13 }, { x: 32 - side * 12, y: 13 }, 5);
      ctx.restore();
    }
    function shell(name: keyof typeof crops, x: number, y: number, w: number, h: number) {
      ctx.save();
      ctx.translate(x - side * 6, y + 6);
      ctx.transform(1, -side * .5, 0, 1, 0, 0);
      ctx.fillStyle = '#48172899';
      ctx.beginPath();
      ctx.ellipse(0, 0, w * .46, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.filter = 'brightness(48%)';
      for (let d = 4; d > 0; d--) sprite(name, side * d, -h - d / 2, w, h);
      ctx.filter = 'none';
      sprite(name, 0, -h, w, h);
      ctx.restore();
    }
    shelf(9);
    shell('scallop', -20, 9, 17, 14);
    shell('star', 0, 9, 16, 15);
    shell('nautilus', 20, 9, 17, 13);
    shelf(-22);
    shell('conch', -12, -22, 30, 17);
    shell('spiral', 17, -22, 18, 12);
  } else {
    ctx.scale(Math.min(1, available / 105), 1);
    ctx.fillStyle = '#24112999';
    ctx.fillRect(-50, -26, 100, 58);
    ctx.translate(-side * 3, 3);
    ctx.fillStyle = '#391a26';
    ctx.fillRect(-50, -29, 100, 55);
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 ? '#76372b' : '#63302a';
      ctx.fillRect(i * 10 - 49, -28, 9, 53);
      ctx.fillStyle = '#a657354d';
      ctx.fillRect(i * 10 - 48, -22 + i, 1, 28);
    }
    for (const y of [-27, 21]) beam(ctx, { x: -51, y }, { x: 51, y }, 6);
    for (const x of [-47,47]) {
      ctx.fillStyle = '#341525';
      ctx.fillRect(x - 4, -32, 9, 62);
      ctx.fillStyle = '#cd6230';
      ctx.fillRect(x - 3, -31, 7, 60);
      ctx.fillStyle = '#ffb948';
      ctx.fillRect(x - 3, -31, 2, 60);
      for (const y of [-27,21]) {
        ctx.fillStyle = '#12545c';
        ctx.fillRect(x - 4, y - 3, 9, 7);
        ctx.fillStyle = '#6fe7cf';
        ctx.fillRect(x - 4, y - 2, 9, 1);
      }
    }
    const tools = kind === 'saws' ? ['saw','saw'] as const : ['hammer','hammer','bar','bar'] as const;
    for (const [i, name] of tools.entries()) {
      const x = (i - (tools.length - 1) / 2) * (80 / tools.length);
      const width = name === 'bar' ? 13 : 19;
      const height = i % 2 ? 38 : 44;
      ctx.filter = 'brightness(0)';
      ctx.globalAlpha = .55;
      sprite(name, x, -18, width, height);
      ctx.globalAlpha = 1;
      ctx.filter = 'brightness(42%)';
      for (let d = 1; d < 5; d++) sprite(name, x - side * d, -25 + d, width, height);
      ctx.filter = 'brightness(120%)';
      sprite(name, x - side * 5, -20, width, height);
    }
  }
  ctx.restore();
}
