import { footfall, type Pose, type stance } from './costume.ts';
import { outfitColors, type SpriteAppearance } from './sprite.ts';
import { ramp } from './regalia.ts';

type Stance = ReturnType<typeof stance>;
type Point = { x: number; y: number };
type Context = CanvasRenderingContext2D;

// A side-view knee is the forward intersection of the two leg segments.
// Keep the ankle pinned when the pelvis drops during weight transfer.
export function leg(s: Stance, sign: number) {
  const { travel,lift,pitch } = footfall(s.walk,sign > 0);
  const h = s.height;
  const hip = { x: 64 + (s.profile ? 0 : sign*s.width*.078 + s.lean), y: s.top+h*.445 };
  const depth = travel*(s.rear ? -1 : 1);
  const ankle = {
    x: 64 + (s.profile ? travel*h*.21 : (s.diagonal ? travel*h*.135 : 0) + sign*s.width*(s.resting ? .154 : .114)),
    y: s.ground - h*.083 - lift*h/72*(s.profile ? 1 : .55) - (s.profile ? 0 : (1+depth)*2),
  };
  const dx = ankle.x-hip.x, dy = ankle.y-hip.y;
  const distance = Math.hypot(dx,dy);
  const bend = Math.sqrt(Math.max(0,(h*.255)**2 - distance**2/4));
  const knee = {
    x: hip.x + dx/2 + (s.profile ? -bend*dy/distance : s.diagonal ? -bend*.58 : sign*lift*.07),
    y: hip.y + dy/2 + (s.profile ? bend*dx/distance : -lift*.32),
  };
  return { hip,knee,ankle,pitch };
}

export function arm(s: Stance, sign: number, pose: Pose) {
  const h = s.height;
  const swing = sign*s.stride;
  const shoulder = {
    x: 64+s.lean+(s.profile ? 0 : sign*s.width*.198),
    y: s.top+h*.165,
  };
  const attack = sign > 0 ? s.thrust : 0;
  const extension = attack*(pose === 'slash' ? 2.95-2.25*s.progress : 1.6);
  const akimbo = s.resting && sign === s.beltHand && !s.profile;
  const atRest = s.guard ? .56 : akimbo ? .95 : .38;
  const angle = s.profile ? .25-swing*.74-extension : (s.diagonal ? -.39*swing : 0) + sign*((s.resting ? atRest : .38) + swing*.09 + extension);
  const elbow = {
    x: shoulder.x+Math.sin(angle)*h*.19,
    y: shoulder.y+Math.cos(angle)*h*.19,
  };
  const flex = s.walk ? .78+swing*.27 : .34;
  const bend = s.resting && s.guard ? (akimbo ? .82 : .48) : 1.02;
  const forearm = s.profile ? angle-flex*(1-attack)
    : akimbo || (s.guard && s.resting) ? -sign*bend : angle-sign*(.41+.64*Math.max(0,swing));
  const hand = {
    x: elbow.x+Math.sin(forearm)*h*.218,
    y: elbow.y+Math.cos(forearm)*h*.218 - (s.profile ? 0 : Math.max(0,swing)*8),
  };
  return { shoulder,elbow,hand };
}

function segment(ctx: Context, a: Point, b: Point, width: number, color: string) {
  ctx.lineCap = 'round';
  for (const [w,shade,offset] of [[width+3,'#21152b',0],[width,ramp(color,-.45),0],
    [width*.68,color,-1],[width*.26,ramp(color,.28),-2]] as const) {
    ctx.strokeStyle = shade;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(a.x+offset,a.y);
    ctx.lineTo(b.x+offset,b.y);
    ctx.stroke();
  }
}

export function dress(ctx: Context, art: HTMLCanvasElement, sheet: HTMLImageElement,
  look: SpriteAppearance, s: Stance, pose: Pose) {
  const { profile,rear,width,height,top,lean } = s;
  const { primary } = outfitColors(look);
  const material = look.characterClass === 'Paladin' ? 1 :
    ['Fighter','Cleric'].includes(look.characterClass) ? 0 :
    ['Rogue','Warlock','Sorcerer','Wizard'].includes(look.characterClass) ? 3 : 2;
  const ink = ramp(primary,-.48);
  const thickness = width*.163;
  const limb = (column: number,x: number,y: number,w: number,h: number) => {
    const id = 12+material*4+column;
    ctx.drawImage(sheet,id%8*160,Math.floor(id/8)*160,160,160,x,y,w,h);
  };

  function drawLeg(sign: number) {
    const { hip,knee,ankle,pitch } = leg(s,sign);
    ctx.save();
    segment(ctx,hip,knee,thickness,ink);
    segment(ctx,knee,ankle,thickness*.76,'#50303a');
    const w = thickness*(profile ? 1.55 : s.resting ? 1.34 : 1.11);
    const boot = height*.32;
    ctx.save();
    ctx.translate(ankle.x,ankle.y);
    const shinAngle = Math.atan2(knee.x-ankle.x,knee.y-ankle.y);
    ctx.rotate(profile ? (pitch < -.4 ? .55*shinAngle + .45*pitch : pitch) : 0);
    if (!profile && !s.diagonal && sign > 0) ctx.scale(-1,1);
    const turned = s.diagonal || profile || s.resting;
    limb(turned ? 3 : 2,turned ? -w*.65 : -w*.5,-boot*.74,w,boot);
    ctx.restore();
    if (!rear) limb(1,knee.x-thickness*.59,knee.y-thickness*.48,thickness*1.14,thickness);
    ctx.restore();
  }

  function drawArm(sign: number, section: 'upper'|'lower'|'full' = 'full') {
    const { shoulder,elbow,hand } = arm(s,sign,pose);
    const bare = ['Barbarian','Monk'].includes(look.characterClass);
    if (section !== 'lower') {
      segment(ctx,shoulder,elbow,thickness*.86,bare ? look.skinColor : primary);
    }
    if (section === 'upper') return;
    segment(ctx,elbow,hand,thickness*.62,ink);
    ctx.save();
    ctx.translate(elbow.x,elbow.y);
    ctx.rotate(Math.atan2(elbow.x-hand.x,hand.y-elbow.y));
    if (!profile && sign < 0) ctx.scale(-1,1);
    const length = Math.hypot(hand.x-elbow.x,hand.y-elbow.y);
    limb(0,-thickness*.56,-4,thickness*1.12,length+9);
    ctx.restore();
    // Seat the class-specific pauldron above the moving bicep.
    if (profile && sign > 0 && !bare) {
      ctx.save();
      ctx.translate(shoulder.x,shoulder.y);
      ctx.rotate(-.18*s.stride);
      const span = width*.28;
      ctx.drawImage(art,49,6,31,20,-span/2,-height*.104,span,height*.18);
      ctx.restore();
    }
  }

  // Draw the far limbs behind the pelvis. The near arm crosses the chest.
  if (profile) {
    ctx.save();
    ctx.filter = 'brightness(68%)';
    drawLeg(-1);
    drawArm(-1);
    ctx.restore();
  } else {
    drawLeg(-1);
  }
  drawLeg(1);
  if (rear) {
    drawArm(-1);
    drawArm(1);
  } else if (!profile) {
    drawArm(-1,'upper');
    drawArm(1,'upper');
  }
  ctx.save();
  ctx.translate(64+lean-width/2,top);
  ctx.scale(width/128,height*(s.walk ? .0085 : .009));
  // The collar stays at the shoulder pivot as the hem trails the hips.
  const trail = profile ? (s.walk ? .09 : 0) : -.065*s.stride;
  ctx.transform(1,0,trail,1,0,0);
  ctx.drawImage(art,0,0);
  ctx.restore();
  if (!rear) {
    if (!profile) drawArm(-1,'lower');
    drawArm(1,profile ? 'full' : 'lower');
  }
}
