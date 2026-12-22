import { facePixels } from '../src/face.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { shadeColor } from '../src/pixel-art.ts';
import { type SpriteAppearance, overworldLayers, hairStyles, beardStyles, headwearStyles } from '../src/sprite.ts';
import { species } from '../src/rules.ts';

const base = { species: 'Human' as const, characterClass: 'Fighter' as const, skinColor: '#bc8064', hairColor: '#342b28', gender: 'Neutral', headwear: 'None', eyewear: 'None', beardColor: '#6f4a23', hairStyle: 'Short', beardStyle: 'None' };

test('class outfits and gender select matching LPC layers', () => {
  for (const [gender, body] of [['Male', 'male'], ['Female', 'female'], ['Neutral', 'teen']]) {
    const fighter = overworldLayers({ ...base, gender }).map(layer => layer.path);
    assert.ok(fighter.includes('body/bodies/' + body));
    assert.ok(fighter.includes('torso/armour/plate/' + body));
    const rogue = overworldLayers({ ...base, gender, characterClass: 'Rogue' }).map(layer => layer.path);
    assert.ok(rogue.includes('torso/armour/leather/' + body));
    assert.ok(rogue.includes('neck/scarf'));
    const druid = overworldLayers({ ...base, gender, characterClass: 'Druid' }).map(layer => layer.path);
    assert.ok(druid.indexOf('cape/solid/bg') === 0);
    assert.ok(druid.includes('cape/solid/fg'));
    assert.ok(!druid.some(path => path.includes('armour')));
  }
});

test('each selectable LPC layer has credits and matches the prepared catalog when available', () => {
  const sheets = new URL('../public/lpc-generator/spritesheets/', import.meta.url);
  const prepared = existsSync(sheets);
  const credits = readFileSync(new URL('../public/sprite-credits.txt', import.meta.url), 'utf8').split(/\r?\n/);
  const files = new Set<string>();
  for (const ancestry of species) {
    for (const gender of ['Female', 'Male', 'Neutral']) {
      for (const characterClass of ['Fighter', 'Rogue', 'Druid'] as const) {
        const options = [
          ...Object.keys(hairStyles).map(hairStyle => ({ hairStyle })),
          ...Object.keys(beardStyles).map(beardStyle => ({ beardStyle })),
          ...Object.keys(headwearStyles).map(headwear => ({ headwear })),
          { eyewear: 'Round glasses' },
        ];
        for (const option of options) {
          const layers = overworldLayers({ ...base, species: ancestry, gender, characterClass, ...option });
          for (const { path } of layers) {
            files.add(path + '/idle.png');
          }
        }
      }
    }
  }
  for (const file of files) {
    assert.ok(credits.includes(file), file);
    if (prepared) assert.ok(existsSync(new URL(file, sheets)), file);
  }
});

test('skin, hair and beard colors apply to separate layers', () => {
  const layers = overworldLayers({ ...base, beardStyle: 'Long' });
  assert.equal(layers.find(l => l.path.startsWith('body/'))?.tint, base.skinColor);
  assert.equal(layers.find(l => l.path.startsWith('hair/'))?.tint, base.hairColor);
  assert.equal(layers.find(l => l.path.startsWith('beards/'))?.tint, base.beardColor);
  assert.ok(!overworldLayers({ ...base, hairStyle: 'Bald' }).some(l => /^(hair|beards)\//.test(l.path)));
  assert.equal(shadeColor('#000000', 0.5), '#808080');
  assert.match(shadeColor('invalid', -0.3), /^#[0-9a-f]{6}$/);
});

// Compare the composited artwork so a completely obscured layer cannot pass.
function portrait(options: Partial<SpriteAppearance>) {
  const grid = Array<string>(64 * 64).fill('');
  for (const { x, y, width, height, color } of facePixels({ ...base, ...options })) {
    assert.ok([x, y, width, height].every(Number.isInteger));
    assert.ok(x >= 0 && y >= 0 && width > 0 && height > 0 && x + width <= 64 && y + height <= 64);
    for (let row = y; row < y + height; row++) {
      const start = row * 64 + x;
      grid.fill(color, start, start + width);
    }
  }
  return grid.join('|');
}

test('each species has distinct 64x64 portraits across gender, hair and beard combinations', () => {
  const images = new Set<string>();
  for (const ancestry of species) {
    for (const gender of ['Female', 'Male', 'Neutral']) {
      for (const hairStyle of ['Bald', 'Short', 'Long', 'Mohawk']) {
        for (const beardStyle of ['None', 'Short', 'Long', 'Braided']) {
          const image = portrait({ species: ancestry, gender, hairStyle, beardStyle });
          assert.ok(!images.has(image), [ancestry, gender, hairStyle, beardStyle].join(' '));
          images.add(image);
        }
      }
    }
  }
});

test('portrait reflects the selected colors and class clothing', () => {
  const original = portrait({});
  for (const key of ['skinColor', 'hairColor']) {
    assert.ok(portrait({ [key]: '#abcdef' }).includes('#abcdef'));
  }
  assert.equal(portrait({ beardColor: '#abcdef' }), original);
  const bearded = portrait({ beardStyle: 'Braided', beardColor: '#abcdef' });
  assert.ok(bearded.includes('#abcdef') && bearded.includes(base.hairColor));
  assert.equal(new Set([original, portrait({ characterClass: 'Druid' }), portrait({ characterClass: 'Rogue' })]).size, 3);
});

test('each new style has distinct portrait artwork and glasses can be layered over headwear', () => {
  for (const [field, choices] of Object.entries({ hairStyle: hairStyles, beardStyle: beardStyles, headwear: headwearStyles })) {
    const images = Object.keys(choices).map(value => portrait({ [field]: value }));
    assert.equal(new Set(images).size, images.length, field);
  }
  for (const headwear of Object.keys(headwearStyles)) {
    const options = { ...base, headwear, eyewear: 'Round glasses' };
    assert.notEqual(portrait(options), portrait({ headwear }));
    const layers = overworldLayers(options);
    assert.ok(layers.some(layer => layer.path.startsWith('facial/glasses/')));
    assert.equal(layers.some(layer => layer.path.startsWith('hat/')), headwear !== 'None');
  }
});

test('both outfit colors reach the portrait and the class-specific LPC layers', () => {
  for (const characterClass of ['Fighter', 'Rogue', 'Druid'] as const) {
    const options = { ...base, characterClass, primaryColor: '#abdbea', secondaryColor: '#883344' };
    const layers = overworldLayers(options);
    for (const color of [options.primaryColor, options.secondaryColor]) {
      assert.ok(layers.some(layer => layer.tint === color));
      assert.ok(portrait(options).includes(color));
    }
  }
});
