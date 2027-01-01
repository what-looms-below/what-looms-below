type Context = CanvasRenderingContext2D;

// The forward face stays on the threshold. In wall coordinates the top
// and the exposed jamb recede one vertical unit per horizontal unit.
export function doorFrame(ctx: Context, width: number, height: number, slope: number, locked: boolean) {
  if (ctx.globalAlpha < 1) return;
  const edge = width / 2 - 4;
  const depth = locked ? 39 : 27;
  // Back the transparent edges of the atlas trim with continuous timber.
  ctx.fillStyle = '#542b20';
  ctx.fillRect(-edge, -height + 5, edge * 2, height - 7);
  ctx.save();
  ctx.shadowBlur = 0;
  ctx.filter = 'none';
  ctx.scale(slope, 1);
  ctx.save();
  ctx.translate(edge - 2, -height + 5);
  ctx.transform(1, -1, 0, 1, 0, 0);
  ctx.fillStyle = '#281823';
  ctx.fillRect(0, 0, depth, height - 6);
  for (let x = 1; x < depth - 2; x += 7) {
    ctx.fillStyle = x % 2 ? '#744022' : '#61301c';
    ctx.fillRect(x, 2, 6, height - 10);
    ctx.fillStyle = '#ab6035';
    ctx.fillRect(x, 3, 1, height - 12);
  }
  for (const y of [0, 24, height - 32]) {
    ctx.fillStyle = '#351b18';
    ctx.fillRect(0, y, depth + 1, 25);
    ctx.fillStyle = '#95512c';
    ctx.fillRect(0, y + 2, depth - 1, 20);
    ctx.fillStyle = '#cc8347';
    ctx.fillRect(0, y + 2, depth - 1, 3);
    ctx.fillStyle = '#442725';
    ctx.fillRect(10, y + 10, 5, 6);
    ctx.fillStyle = '#f2be78';
    ctx.fillRect(10, y + 10, 4, 3);
  }
  ctx.restore();
  ctx.translate(-edge, -height + 6);
  ctx.transform(1, 0, 1, -1, 0, 0);
  ctx.fillStyle = '#3a2024';
  ctx.fillRect(0, 0, edge * 2, depth);
  ctx.fillStyle = '#b77040';
  ctx.fillRect(1, 1, edge * 2 - 3, depth - 2);
  for (let y = 2; y < depth - 2; y += 10) {
    ctx.fillStyle = '#62331f';
    ctx.fillRect(2, y, edge * 2 - 5, 1.8);
    ctx.fillStyle = '#ebaa64';
    ctx.fillRect(2, y + 2, edge * 2 - 6, 1.6);
    ctx.fillStyle = '#89472e';
    ctx.fillRect(12 + y * 2, y + 3, 37, 1);
  }
  ctx.restore();
}

// Each bay has an exposed wooden deck. Books sit at different depths,
// with page blocks and covers projecting back along the wall normal.
export function shelfContents(ctx: Context, sheet: HTMLImageElement, origin: number,
  width: number, height: number, side: number) {
  const unit = sheet.width / 600;
  ctx.save();
  ctx.translate(-width / 2, -height);
  ctx.scale(width / 167, height / 175);
  function block(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  block(23, 41, 123, 116, '#371f1b');
  const bays = width > 200 ? 2 : 1;
  for (let bay = 0; bay < bays; bay++) {
    ctx.save();
    ctx.translate(24 + bay * 120 / bays, 41);
    ctx.scale(1 / bays, .59);
    ctx.translate(-24, -41);
    for (const bottom of [74, 114, 154, 194, 234]) {
      ctx.save();
      ctx.translate(25, bottom);
      ctx.beginPath();
      ctx.rect(0, -32, 119, 33);
      ctx.clip();
      block(0, -32, 119, 33, '#1e1018');
      for (let d = 0; d < 8; d++) {
        block(0, -d, 119, 1, d === 0 ? '#ffca76' : d < 4 ? '#b0713c' : '#804123');
        block(side > 0 ? d : 118 - d, -32, 1, 32 - d, '#51261c');
      }
      const scrolls = bottom === (bay ? 74 : 194) || (bay === 1 && bottom === 154);
      const shrine = scrolls || bottom === (bay ? 194 : 114);
      const colors = ['#9b3b28', '#486078', '#995636', '#446357', '#823340'];
      for (let n = 0; n < 10; n++) {
        const i = side > 0 ? n : 9 - n;
        if (shrine && i >= 2 && i <= 7) continue;
        const seed = i * 7 + bay * 11 + origin + Math.floor(bottom / 7);
        const x = 4 + i * 11;
        const y = -2 - seed % 4;
        const h = 16 + seed % 9;
        const color = colors[seed % colors.length];
        block(x - 1, y - h, 12, h + 1, '#1b0c14');
        for (let d = 6; d > 0; d--) {
          block(x + side * d, y - h - d, 10, h, '#44212a');
          block(x + side * d + 1, y - h - d, 8, 1, d % 3 ? '#d9af72' : '#a1744d');
        }
        block(x, y - h, 10, h, color);
        // Borrow the painted leather grain from individual atlas spines.
        ctx.globalAlpha = .68;
        ctx.drawImage(sheet, (origin + 25 + i * 11) * unit, 58 * unit, 10 * unit, 27 * unit,
          x, y - h, 10, h);
        ctx.globalAlpha = 1;
        block(x + 1, y - h, 2, h, '#ffefbc46');
        block(x + 8, y - h, 2, h, '#250d1a70');
        for (const line of [2, h - 4]) block(x, y - h + line, 9, 1, '#efbc67');
        block(x + 3, y - h + 6, 4, 3, seed % 3 ? '#502328' : '#f5cb83');
      }
      if (shrine) {
        // Raised objects cast a shadow on the shelf and catch light on top.
        const source = scrolls ? 126 : origin === 28 ? 126 : origin === 215 ? 275 : 466;
        const w = origin === 28 ? 46 : 48;
        ctx.fillStyle = '#25101cbb';
        ctx.beginPath();
        ctx.ellipse(60, -4, 32, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        if (!scrolls && origin === 215) {
          for (const x of [40, 60, 80]) {
            const h = x === 60 ? 17 : 11;
            block(x - 7, -7, 14, 3, '#794528');
            block(x - 6, -8, 12, 2, '#ffc364');
            block(x - 4, -8 - h, 8, h, '#bb8354');
            block(x - 3, -8 - h, 5, h, '#fff0bd');
            block(x - 4, -9 - h, 8, 2, '#fffcdc');
            ctx.shadowColor = '#ffa72d';
            ctx.shadowBlur = 7;
            block(x - 2, -15 - h, 4, 6, '#ff9e21');
            block(x - 1, -14 - h, 2, 5, '#fffada');
            ctx.shadowBlur = 0;
          }
        } else {
          for (let d = 3; d >= 0; d--) {
            ctx.filter = d ? 'brightness(.52)' : 'brightness(1.04)';
            ctx.drawImage(sheet, source * unit, 94 * unit, w * unit, 32 * unit,
              33 + side * d, -30 - d, 54, 26);
          }
        }
      }
      ctx.restore();
      block(23, 1 + bottom, 123, 3, '#64321d');
      block(23, bottom, 123, 2, '#ffd286');
    }
    ctx.restore();
  }
  ctx.restore();
}


export function lightSlit(ctx: Context, slope: number, height: number) {
  ctx.save();
  ctx.scale(slope, 1);
  ctx.fillStyle = '#091125';
  ctx.fillRect(-15, -height, 30, height);
  ctx.fillStyle = '#314e81';
  ctx.fillRect(-13, -height + 3, 10, height - 6);
  ctx.fillStyle = '#92b5d4';
  ctx.fillRect(-15, -3, 30, 4);
  ctx.shadowColor = '#ffdb83';
  ctx.shadowBlur = 21;
  ctx.fillStyle = '#ffd778';
  ctx.fillRect(-3, -height + 3, 15, height - 9);
  ctx.fillStyle = '#ffffe4';
  ctx.fillRect(0, -height + 4, 10, height - 11);
  ctx.restore();
}

export function moonOffering(ctx: Context, slope: number) {
  ctx.save();
  // Suspended bronze votive showing the waxing, full and waning moon.
  ctx.shadowColor = '#050d23';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 4;
  ctx.shadowOffsetX = -slope * 3;
  ctx.fillStyle = '#daa25b';
  ctx.fillRect(-2, -110, 4, 100);
  for (const phase of [-1, 0, 1]) {
    ctx.save();
    ctx.translate(0, -55 + 38 * phase);
    const radius = phase ? 14 : 21;
    const disk = new Path2D();
    disk.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#331d24';
    ctx.fill(disk);
    ctx.shadowColor = 'transparent';
    // Extrude the casting along the wall normal. Keep the moon phases upright.
    const bronze = ctx.createLinearGradient(0, -radius, 0, radius);
    bronze.addColorStop(0, '#ffdb91');
    bronze.addColorStop(.24, '#bc773e');
    bronze.addColorStop(.7, '#603125');
    bronze.addColorStop(1, '#281824');
    ctx.fillStyle = bronze;
    for (let d = 0; d < 9; d++) {
      ctx.translate(-slope, 1);
      ctx.fill(disk);
    }
    ctx.strokeStyle = '#422334';
    ctx.lineWidth = 3;
    ctx.stroke(disk);
    const rim = ctx.createLinearGradient(0, -radius, 0, radius);
    rim.addColorStop(0, '#fff3b7');
    rim.addColorStop(.5, '#d9974d');
    rim.addColorStop(1, '#855232');
    ctx.fillStyle = rim;
    ctx.scale(phase || 1, 1);
    ctx.beginPath();
    ctx.arc(0, 0, phase ? 14 : 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#282244';
    ctx.beginPath();
    ctx.arc(0, 0, phase ? 12 : 18, 0, Math.PI * 2);
    ctx.fill();
    const ivory = ctx.createRadialGradient(-4, -6, 1, 0, 0, 15);
    ivory.addColorStop(0, '#fffef3');
    ivory.addColorStop(.65, '#ffe9af');
    ivory.addColorStop(1, '#b57441');
    ctx.fillStyle = ivory;
    ctx.beginPath();
    ctx.arc(0, 0, phase ? 10 : 14, 0, Math.PI * 2);
    ctx.fill();
    if (phase) {
      ctx.fillStyle = '#282244';
      ctx.beginPath();
      ctx.ellipse(4, 0, 7, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}
