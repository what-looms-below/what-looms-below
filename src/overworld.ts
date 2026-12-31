import { directions, nextDirection, walkFramesPerSecond, stride, nextStep, type Direction } from './walk.ts';
import type { SpriteAppearance } from './sprite.ts';
import { castSheet, heroSheet, paintHead } from './cast.ts';
import { dress } from './rig.ts';
import { costume, frames, stance, tail, tileHeight, tileWidth, type Pose } from './costume.ts';
import { ramp } from './regalia.ts';

const stepMilliseconds = 1000 / walkFramesPerSecond;

function drawGround(ctx: CanvasRenderingContext2D) {
  ctx.clearRect(0,0,tileWidth,tileHeight);
  ctx.fillStyle = '#21183566';
  ctx.beginPath();
  ctx.ellipse(64,134,29,7,0,0,2*Math.PI);
  ctx.fill();
}

export class OverworldRenderer {
  constructor(private readonly root = './') {}
  private wardrobe?: Promise<HTMLImageElement>;
  private revision = 0;
  private timer?: number;
  private turnTimer?: number;
  private paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private frame = this.paused ? 0 : 1;

  private preview?: {
    canvas: HTMLCanvasElement;
    appearance: SpriteAppearance;
    direction: Direction;
    paint?: (frame: number) => void;
  };

  stop() {
    this.preview = undefined;
    window.clearInterval(this.turnTimer);
    this.revision++;
    window.clearInterval(this.timer);
  }

  private async prepare(canvas: HTMLCanvasElement, appearance: SpriteAppearance, direction: Direction, pose: Pose = 'walk') {
    const revision = this.revision;
    const context = canvas.getContext('2d');
    if (!context) return;
    const strip = await this.animationStrip(appearance, direction, pose).catch(error => {
      if (revision !== this.revision) return;
      context.clearRect(0, 0, canvas.width, canvas.height);
      throw error;
    });
    if (!strip || revision !== this.revision || !canvas.isConnected) return;
    canvas.width = tileWidth;
    canvas.height = tileHeight;
    context.imageSmoothingEnabled = false;
    return (frame: number) => {
      drawGround(context);
      context.drawImage(strip,frame*tileWidth,0,tileWidth,tileHeight,0,0,tileWidth,tileHeight);
    };
  }

  private advance() {
    this.frame = nextStep(this.frame);
  }

  private animate(paint: () => void) {
    paint();
    if (!this.paused) {
      this.timer = window.setInterval(() => {
        this.advance();
        paint();
      }, stepMilliseconds);
    }
  }

  // Keep the preview clock independent of colour edits. Only the visible
  // heading needs a painter, and it draws just the current frame.
  async draw(canvas: HTMLCanvasElement, appearance: SpriteAppearance) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (this.preview?.canvas === canvas && reduced === this.paused) {
      this.preview.appearance = appearance;
      return this.refreshPreview();
    }
    this.stop();
    this.paused = reduced;
    this.frame = this.paused ? 0 : 1;
    canvas.width = tileWidth;
    canvas.height = tileHeight;
    this.preview = {
      canvas, appearance,
      direction: this.paused ? 'down' : directions[Math.floor(Math.random()*directions.length)],
    };
    if (!this.paused) {
      this.turnTimer = window.setInterval(() => {
        if (!this.preview) return;
        this.preview.direction = nextDirection(this.preview.direction);
        void this.refreshPreview().catch(() => {
          const warning = canvas.closest('form')?.querySelector<HTMLElement>('#sprite-error');
          if (warning) warning.hidden = false;
        });
      }, 2000);
    }
    this.animate(() => this.preview?.paint?.(this.frame));
    return this.refreshPreview();
  }

  private async refreshPreview() {
    const preview = this.preview!;
    const revision = ++this.revision;
    const ctx = preview.canvas.getContext('2d');
    if (!ctx) return;
    const paint = await this.framePainter(preview.appearance, preview.direction, 'walk');
    if (revision !== this.revision || !preview.canvas.isConnected) return;
    ctx.imageSmoothingQuality = 'high';
    preview.paint = frame => {
      drawGround(ctx);
      paint(ctx,frame);
    };
    preview.paint(this.frame);
    return true;
  }

  // Grid members share one clock and the same sheet cache as the designer.
  drawGallery(sprites: Map<HTMLCanvasElement, SpriteAppearance>, toggle: HTMLButtonElement, warning: HTMLElement) {
    this.stop();
    this.frame = this.paused ? 0 : 1;
    const painters: Array<(frame: number) => void> = [];
    const play = () => {
      window.clearInterval(this.timer);
      toggle.textContent = this.paused ? 'Walk' : 'Pause';
      this.animate(() => {
        for (const paint of painters) paint(this.paused ? 0 : this.frame);
      });
    };
    toggle.onclick = () => {
      this.paused = !this.paused;
      play();
    };
    play();
    for (const [canvas, appearance] of sprites) {
      this.prepare(canvas, appearance, 'down').then(paint => {
        if (!paint || !canvas.isConnected) return;
        // Frame zero is the standing pose, outside the eight walking frames.
        const offset = Math.floor(Math.random() * stride);
        const draw = (frame: number) => paint(frame === 0 ? 0 : nextStep(frame - 1 + offset));
        painters.push(draw);
        draw(this.paused ? 0 : this.frame);
      }).catch(() => { warning.hidden = false; });
    }
  }

  walkStrip(appearance: SpriteAppearance, direction: Direction) {
    return this.animationStrip(appearance, direction, 'walk');
  }

  private async loadWardrobe() {
    const sheet = new Image();
    sheet.src = this.root + 'outfits.png';
    await sheet.decode();
    return sheet;
  }

  async animationStrip(appearance: SpriteAppearance, direction: Direction, pose: Pose) {
    const paint = await this.framePainter(appearance,direction,pose);
    const strip = document.createElement('canvas');
    strip.width = tileWidth*frames[pose];
    strip.height = tileHeight;
    const ctx = strip.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    for (let frame=0; frame<frames[pose]; frame++) {
      paint(ctx,frame);
      ctx.translate(tileWidth,0);
    }
    return strip;
  }

  private async framePainter(appearance: SpriteAppearance, direction: Direction, pose: Pose) {
    this.wardrobe ??= this.loadWardrobe().catch(error => {
      this.wardrobe = undefined;
      throw error;
    });
    const diagonal = direction.includes('-');
    const rearTurn = diagonal && direction.startsWith('up');
    const facing = diagonal ? rearTurn ? 'up' : 'rest' :
      direction === 'right' || direction === 'left' ? 'left' : direction === 'up' ? 'up' : 'down';
    const [sheet, parts, heads] = await Promise.all([
      this.wardrobe, castSheet(this.root), heroSheet(this.root,appearance,rearTurn),
    ]);
    const outfit = costume(sheet,appearance,direction);
    return (ctx: CanvasRenderingContext2D, frame: number) => {
      const s = stance(appearance,direction,pose,frame);
      ctx.save();
      if (direction.endsWith('right')) {
        ctx.translate(tileWidth,0);
        ctx.scale(-1,1);
      }
      const dragon = appearance.species === 'Dragonborn';
      const neck = 64+s.lean-(s.profile ? 5 : 0);
      if (dragon && !s.rear) tail(ctx,s,appearance.skinColor);
      dress(ctx,outfit,parts,appearance,s,pose);
      if (dragon && s.rear) tail(ctx,s,appearance.skinColor);
      ctx.fillStyle = ramp(appearance.skinColor,-.44);
      ctx.fillRect(neck-6,s.top-5,12,11);
      const span = dragon ? 60 : appearance.species === 'Dwarf' ? 56 : 52;
      if (facing === 'rest') {
        ctx.translate(neck*2,0);
        ctx.scale(-1,1);
      }
      paintHead(ctx,heads,facing,
        neck-span/2,s.top+5-span*.72,span);
      ctx.restore();
    };
  }
}

