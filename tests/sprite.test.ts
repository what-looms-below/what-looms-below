import { facePixels } from '../src/face.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { type SpriteAppearance, shadeColor, spritePixels } from '../src/sprite.ts';
import { species } from '../src/rules.ts';

const base = { species: 'Human' as const, characterClass: 'Fighter' as const, skinColor: '#bc8064', hairColor: '#342b28', outfitColor: '#557864', hairStyle: 'Short', beardStyle: 'None' };

test('all species and classes produce distinct sprite designs', () => {
  const speciesSprites = species.map(value => JSON.stringify(spritePixels({ ...base, species: value })));
  assert.equal(new Set(speciesSprites).size, species.length);
  const classSprites = (['Fighter', 'Rogue', 'Druid'] as const).map(value => JSON.stringify(spritePixels({ ...base, characterClass: value })));
  assert.equal(new Set(classSprites).size, 3);
});

test('appearance colors and styles change the rendered pixels', () => {
  const original = JSON.stringify(spritePixels(base));
  for (const change of [{ skinColor: '#abcdef' }, { hairColor: '#abcdef' }, { outfitColor: '#abcdef' }, { hairStyle: 'Long' }, { beardStyle: 'Braided' }]) {
    assert.notEqual(JSON.stringify(spritePixels({ ...base, ...change })), original);
  }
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
  for (const key of ['skinColor', 'hairColor', 'outfitColor']) {
    assert.ok(portrait({ [key]: '#abcdef' }).includes('#abcdef'));
  }
  assert.equal(new Set([original, portrait({ characterClass: 'Druid' }), portrait({ characterClass: 'Rogue' })]).size, 3);
});
