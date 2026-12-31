import { faceTone } from '../src/cast.ts';
import { hero, faces, faceId } from '../src/roster.ts';
import { leg, arm } from '../src/rig.ts';
import { bodyBands, frameSize, previewHeight, directions, facingDirection, nextDirection, nextStep } from '../src/walk.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { species, classes } from '../src/rules.ts';
import { footfall, costumeRows, dyeChannel, frames, stance, tileHeight } from '../src/costume.ts';
import { outfits } from '../src/sprite.ts';

const base = hero('Human','Fighter','Neutral');

test('all 540 roster entries have portrait and directional artwork and a class costume', () => {
  const identities = new Set<string>();
  for (const ancestry of species) {
    const alternate = readFileSync('public/moods/'+ancestry+'.png');
    assert.equal(alternate.readUInt32BE(16),960);
    assert.equal(alternate.readUInt32BE(20),1200);
    const sheet = readFileSync('public/heroes/'+ancestry+'.png');
    assert.equal(sheet.readUInt32BE(16),4*240);
    assert.equal(sheet.readUInt32BE(20),5*240);
    for (const face of faces) for (const job of Object.keys(classes) as Array<keyof typeof classes>) {
      const look = hero(ancestry,job,face);
      assert.match(look.skinColor,/^#[a-f0-9]{6}$/i);
      identities.add([ancestry,look.face,costumeRows[job]].join('/'));
    }
  }
  assert.equal(identities.size,540);
  assert.equal(faceId('Male'),'1');
  assert.equal(faceId('Neutral'),'2');
  assert.equal(faceId('Female'),'3');
  assert.equal(faceId('invalid'),'2');
});

test('all classes have a distinct outfit with front, profile and rear art', () => {
  const png = readFileSync('public/outfits.png');
  assert.equal(png.readUInt32BE(16), 3 * 128);
  assert.equal(png.readUInt32BE(20), Object.keys(outfits).length * 128);
  assert.deepEqual(Object.keys(costumeRows).sort(), Object.keys(outfits).sort());
  assert.equal(new Set(Object.values(costumeRows)).size, 12);
  assert.equal(dyeChannel(33,50,128), 'primary');
  assert.equal(dyeChannel(45,89,37), 'secondary');
  assert.equal(dyeChannel(196,98,36), undefined);
  assert.equal(dyeChannel(195,195,195), undefined);
});

test('each preview pose keeps a fixed floor and room for headgear', () => {
  for (const ancestry of species) for (const direction of directions) {
    for (const pose of Object.keys(frames) as (keyof typeof frames)[]) {
      for (let frame=0;frame<frames[pose];frame++) {
        const s = stance({ ...base,species:ancestry },direction,pose,frame);
        assert.equal(s.ground,tileHeight-10);
        assert.ok(s.top >= 54);
      }
    }
  }
});

test('overworld body proportions distinguish shorter, taller and slimmer species', () => {
  const human = bodyBands('Human')[1];
  for (const ancestry of ['Gnome', 'Halfling', 'Dwarf'] as const) {
    assert.ok(bodyBands(ancestry)[1].height < human.height);
  }
  assert.ok(bodyBands('Dwarf')[1].width > human.width);
  assert.ok(bodyBands('Goliath')[1].height > human.height);
  assert.ok(bodyBands('Elf')[1].width < human.width);
  assert.equal(bodyBands('Elf')[1].height, human.height);
});

test('each species keeps the head at native scale and the feet on the same baseline', () => {
  for (const ancestry of species) {
    const [head, body, feet] = bodyBands(ancestry);
    assert.ok(head.y >= 0);
    assert.equal(head.width, frameSize);
    assert.equal(head.height, head.rows);
    assert.equal(head.y + head.height, body.y);
    assert.equal(body.y + body.height, feet.y);
    assert.equal(feet.y + feet.height, previewHeight);
    assert.equal(feet.height, feet.rows);
    assert.equal(feet.width, body.width);
    assert.equal(body.x * 2 + body.width, frameSize);
    assert.equal(head.rows + body.rows + feet.rows, frameSize);
  }
});

test('each step plants the supporting foot through the opposite knee lift', () => {
  for (let frame=1; frame<=8; frame++) {
    const near = footfall(frame,false);
    const far = footfall(frame,true);
    assert.equal(Math.min(near.lift,far.lift),0);
    assert.deepEqual(far,footfall(nextStep(frame+3),false));
    if (frame<5) assert.equal(near.lift,0);
  }
  assert.ok(footfall(7,false).lift > footfall(6,false).lift);
  assert.ok(footfall(7,false).lift > footfall(8,false).lift);
});

test('profile knees fold forward and hands counter the leading leg', () => {
  for (const ancestry of species) {
    const pose = (frame: number) => stance({...base,species:ancestry},'left','walk',frame);
    for (const sign of [-1,1]) {
      const contact = pose(sign === -1 ? 1 : 5);
      const passing = pose(sign === -1 ? 7 : 3);
      const { hip,knee,ankle } = leg(passing,sign);
      assert.ok(knee.x < Math.min(hip.x,ankle.x)-8);
      assert.ok(ankle.y < leg(contact,sign).ankle.y-10);
      assert.ok(leg(contact,sign).ankle.x < leg(contact,-sign).ankle.x);
      assert.ok(arm(contact,sign,'walk').hand.x > arm(contact,-sign,'walk').hand.x);
      for (let frame=1;frame<=8;frame++) {
        const { shoulder,elbow,hand } = arm(pose(frame),sign,'walk');
        const cross = (elbow.x-shoulder.x)*(hand.y-elbow.y)-(elbow.y-shoulder.y)*(hand.x-elbow.x);
        assert.ok(cross>50, 'forearm bends independently of the upper arm');
      }
    }
  }
});


test('front and rear thighs meet under the coat without crossing the ankles', () => {
  for (const ancestry of species) for (const direction of ['down','up'] as const) {
    for (let frame=0;frame<9;frame++) {
      const s = stance({...base,species:ancestry},direction,'walk',frame);
      const left = leg(s,-1), right = leg(s,1);
      assert.ok(right.hip.x-left.hip.x < s.width*.16);
      assert.ok(right.ankle.x-left.ankle.x > s.width*.19);
    }
  }
});

test('the three-quarter rest pose releases into a forward walk with a fixed ground line', () => {
  for (const characterClass of Object.keys(outfits) as Array<keyof typeof outfits>) {
    const look = {...base,characterClass};
    const idle = stance(look,'down','idle',0);
    const still = stance(look,'down','walk',0);
    const step = stance(look,'down','walk',1);
    assert.ok(idle.resting && still.resting && !step.resting);
    assert.equal(still.ground,step.ground);
    assert.ok(leg(still,1).ankle.x > leg(step,1).ankle.x);
    const { elbow, hand } = arm(idle,idle.beltHand,'idle');
    assert.ok(Math.abs(hand.x-64) < Math.abs(elbow.x-64));
    for (const attack of ['slash','shoot'] as const) {
      assert.equal(stance(look,'down',attack,0).resting,false);
    }
  }
});

test('eight screen directions and random turns never repeat the current heading', () => {
  const seen = new Set();
  for (const x of [-1,0,1]) for (const y of [-1,0,1]) {
    if (x || y) seen.add(facingDirection({x,y}));
  }
  assert.deepEqual(seen,new Set(directions));
  assert.equal(facingDirection({x:-2,y:1}), 'down-left');
  assert.equal(facingDirection({x:1,y:-3}), 'up');
  for (const direction of directions) {
    const turns = Array.from({length:7},(_,i) => nextDirection(direction,(i+.5)/7));
    assert.equal(new Set(turns).size,7);
    assert.ok(!turns.includes(direction));
  }
});

test('skin shadows, ears and highlights use the skin dye independently of hair', () => {
  for (const [r,g,b] of [[74,23,34],[138,45,28],[241,147,78],[255,204,120]]) {
    assert.ok(faceTone(r,g,b)>0);
  }
  assert.ok(faceTone(22,46,148)<0);
  assert.equal(faceTone(22,12,35),0);
  assert.equal(faceTone(253,253,255),0);
});
