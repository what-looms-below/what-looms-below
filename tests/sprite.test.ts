import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shadeColor, spritePixels, trainerPixels } from '../src/sprite.ts';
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

test('full-art sprites independently reflect species, class and appearance', () => {
  assert.equal(new Set(species.map(value => JSON.stringify(trainerPixels({ ...base, species: value })))).size, species.length);
  assert.equal(new Set((['Fighter', 'Rogue', 'Druid'] as const).map(value => JSON.stringify(trainerPixels({ ...base, characterClass: value })))).size, 3);
  const original = JSON.stringify(trainerPixels(base));
  for (const change of [{ skinColor: '#abcdef' }, { hairColor: '#abcdef' }, { outfitColor: '#abcdef' }, { hairStyle: 'Long' }, { beardStyle: 'Braided' }]) {
    assert.notEqual(JSON.stringify(trainerPixels({ ...base, ...change })), original);
  }
  for (const characterClass of ['Fighter', 'Rogue', 'Druid'] as const) {
    for (const pixel of trainerPixels({ ...base, characterClass })) {
      assert.ok([pixel.x, pixel.y, pixel.width, pixel.height].every(Number.isFinite));
      assert.ok(pixel.width > 0 && pixel.height > 0 && pixel.x >= 0 && pixel.y >= 0 && pixel.x + pixel.width <= 64 && pixel.y + pixel.height <= 80);
    }
  }
});
