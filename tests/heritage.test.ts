import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lineageGuide, lineages, speciesSize } from '../src/heritage.ts';
import { portraitOptions, portraitTheme, portraitPixels, portraitSize } from '../src/portrait.ts';
import { species } from '../src/rules.ts';

test('species determine size without a separate choice', () => {
  assert.deepEqual(species.filter(name => speciesSize(name) === 'Small'), ['Gnome', 'Halfling']);
});

test('each lineage has its own theme and explains its effects', () => {
  for (const name of species) {
    const variants = lineages[name] ?? [];
    const themes = new Set([JSON.stringify(portraitTheme(name, '', 'Automatic'))]);
    for (const variant of variants) {
      const [story, effect] = lineageGuide(name, variant);
      assert.ok(story && effect);
      const theme = portraitTheme(name, variant, 'Automatic');
      assert.ok(theme);
      themes.add(JSON.stringify(theme));
    }
    assert.equal(themes.size, variants.length + 1);
  }
  assert.match(lineageGuide('Elf', 'Drow')[1], /24 squares/);
  assert.match(lineageGuide('Dragonborn', 'Silver (Cold)')[1], /half cold damage/);
});

test('manual themes stay fixed across lineages and render within the portrait', () => {
  const look = { species: 'Elf', characterClass: 'Fighter', skinColor: '#bc8064', hairColor: '#342b28',
    gender: 'Neutral', eyeColor: '#448681', headwear: 'None', eyewear: 'None',
    beardColor: '#342b28', hairStyle: 'Short', beardStyle: 'None' } as const;
  const images = new Set<string>();
  for (const option of portraitOptions) {
    const theme = portraitTheme('Elf', 'Drow', option);
    assert.deepEqual(theme, portraitTheme('Elf', 'High Elf', option));
    const pixels = portraitPixels(look, theme);
    assert.ok(pixels.every(p => p.x >= 0 && p.y >= 0 && p.x + p.width <= portraitSize && p.y + p.height <= portraitSize));
    images.add(JSON.stringify(pixels));
  }
  assert.equal(images.size, 5);
});
