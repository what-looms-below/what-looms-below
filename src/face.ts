import { hornPixels } from './horns.ts';
import { pixelArt, shadeColor, type PixelRect } from './pixel-art.ts';
import { outfitColors, type SpriteAppearance } from './sprite.ts';

const ink = '#231b29';
const ivory = '#fff2d6';
const gold = '#edba62';

/** Original 64×64 bust, lit from the upper left. Coordinates are x,y pairs. */
export function facePixels(appearance: SpriteAppearance): PixelRect[] {
  const { species, gender, hairStyle, beardStyle, characterClass, skinColor: skin, hairColor: hair } = appearance;
  const { primary: cloth, secondary } = outfitColors(appearance);
  const { pixels, dot, line, fill } = pixelArt();
  function shape(color: string, ...points: number[]) {
    fill(color, ...points);
    line(ink, ...points, points[0], points[1]);
  }
  const shade = shadeColor(skin, -0.26);
  const deep = shadeColor(skin, -0.53);
  const light = shadeColor(skin, 0.26);
  const darkHair = shadeColor(hair, -0.42);
  const sheen = shadeColor(hair, 0.28);
  const fold = shadeColor(cloth, -0.46);
  const trim = shadeColor(cloth, 0.31);
  const dragon = species === 'Dragonborn';
  const broad = ['Dwarf', 'Orc', 'Goliath'].includes(species);
  const feminine = gender === 'Female';
  const masculine = gender === 'Male';

  if (hairStyle === 'Pigtails') {
    for (const x of [8,55]) {
      shape(darkHair, x-6,18, x-3,12, x+5,13, x+7,22, x+6,39, x,34, x-6,41);
      fill(hair, x-4,19, x,14, x+4,16, x+5,32, x,26, x-4,33);
      line(sheen, x-3,22, x,16, x+3,18);
    }
  }
  if (hairStyle === 'Long') {
    shape(darkHair, 12,20, 51,20, 54,43, 59,53, 54,50, 56,60, 10,60, 12,49, 6,54, 10,42);
    fill(hair, 13,27, 16,45, 10,52, 13,43, 9,47);
    fill(hair, 50,32, 54,48, 51,45, 53,54, 47,48);
  }

  // Neck, shoulders and class clothing
  shape(shade, 25,42, 44,38, 45,51, 53,58, 25,63);
  fill(deep, 26,46, 43,42, 31,56, 26,56);
  shape(cloth, 2,63, 7,56, 22,50, 30,59, 45,48, 60,56, 63,63);
  fill(fold, 15,63, 22,53, 30,60, 46,50, 53,63);
  line(trim, 7,57, 20,52, 26,60);
  if ((characterClass === 'Fighter' || characterClass === 'Paladin')) {
    shape(shadeColor(secondary, -.4), 32,63, 36,56, 46,49, 54,50, 61,55, 63,63);
    fill(secondary, 35,62, 38,56, 46,50, 53,51, 57,54, 48,54, 41,57);
    line(ivory, 38,56, 46,50, 52,51);
    line(ink, 42,63, 48,57, 58,57);
    line(gold, 44,63, 49,58, 57,58);
    dot(gold, 38,60, 2,2);
  } else if ((characterClass === 'Rogue' || characterClass === 'Barbarian')) {
    shape(shadeColor(secondary, -.38), 17,48, 31,53, 50,44, 53,52, 45,57, 22,63, 16,55);
    fill(secondary, 18,50, 31,55, 49,46, 45,51, 26,59);
    line(shadeColor(secondary, .32), 21,53, 29,56, 39,52);
  } else {
    shape(secondary, 32,62, 38,53, 53,46, 48,56, 41,61);
    fill(shadeColor(secondary, .45), 34,60, 39,54, 50,48);
    shape(gold, 25,59, 30,55, 35,59, 30,63);
    dot('#27594e', 29,58, 3,3);
  }

  // Jaw width and chin vary independently of the hairstyle.
  const jaw = (broad ? 3 : 0) + (masculine ? 2 : feminine ? -1 : 0);
  if (dragon) {
    // The brow, snout and jaw share a single outer contour.
    shape(shade, 14,25, 16,17, 22,10, 29,7, 39,8, 47,13, 51,22, 49,36,
      42+jaw,45, 31+jaw,51, 22,52, 13,50, 9,47, 7,42, 8,38, 14,35);
    fill(skin, 15,25, 17,17, 23,10, 31,8, 39,10, 44,16, 43,33, 39+jaw,43,
      31,47, 23,50, 13,48, 9,44, 8,41, 9,38, 15,35);
  } else {
    shape(shade, 14,25, 16,17, 22,10, 29,7, 39,8, 47,13, 51,22, 49,36,
      42+jaw,45, 31+jaw,52, 25-jaw,52, 17-jaw,44, 14,36);
    fill(skin, 15,25, 17,17, 23,10, 31,8, 39,10, 44,16, 43,33, 39+jaw,43, 30,50, 25-jaw,51, 18-jaw,43, 15,36);
  }
  fill(light, 17,22, 21,14, 28,10, 34,10, 23,17);
  fill(light, 17,35, 22,36, 20,40, 18,39);
  fill(light, 32,37, 39,35, 36,38);
  if (species === 'Goliath') {
    fill('#446579', 36,19, 42,22, 40,34, 36,42, 37,35, 39,24);
    line('#96b6be', 40,23, 38,34, 36,38);
  }
  if (species === 'Halfling') {
    for (const x of [17,19,21,32,35,38]) dot(deep, x, 37 + x % 3);
    dot(deep, 34,40);
  }

  if (dragon) {
    // Offset rows of scutes wrap around the brow, cheek and lower jaw.
    for (const [x,y] of [[21,17],[27,16],[33,17],[24,20],[30,20],[36,21],[40,24],
      [40,35],[37,38],[42,39],[35,42],[39,43],[25,48],[31,48]]) {
      fill(shade, x-2,y, x+2,y, x,y+2);
      line(deep, x-2,y, x,y+2, x+2,y);
      dot(light, x-1,y, 2);
    }
    fill(shade, 15,28, 16,23, 24,26, 26,30);
    fill(shade, 28,30, 32,25, 43,22, 38,28);
    line(light, 30,27, 38,24);
  }
  // Far eye is foreshortened. Leave a bright catchlight against the iris.
  for (const x of [17,30]) {
    const width = x === 17 ? 6 : 9;
    const top = masculine ? 31 : feminine ? 29 : 30;
    const iris = x + (x === 17 ? 1 : 2);
    fill(shade, x-1,top, x+2,top-3, x+width,top-2, x+width,top+2, x,34);
    fill(ivory, x,top+1, x+width-1,top, x+width-2,33, x+2,34, x,33);
    dot(ink, iris,top, 4,35-top);
    if (dragon) {
      dot(appearance.eyeColor, iris-1,top+1, 6,34-top);
      dot(ink, iris+1,top, 1,35-top);
    } else {
      dot(appearance.eyeColor, iris+1,top+1, 2,34-top);
      dot(ink, iris+1,top+1);
    }
    dot(ivory, iris,top+1);
    line(ink, x-1,top+1, x+2,top-1, x+width-2,top-1, x+width,top);
    dot(ink, x+1,top, width-1);
    if (feminine) line(ink, x+width-1,top, x+width+1,top-2);
    const outer = x === 17 ? x : x+width;
    const inner = x === 17 ? x+width : x;
    line(darkHair, outer,25, x+3,25, inner,27);
    if (masculine || species === 'Gnome') line(ink, outer,26, x+3,26, inner,28);
  }

  if (dragon) {
    // Carry the bridge highlight down from between the eyes. Only the
    // opening of the mouth gets an ink line, which tapers into the cheek.
    fill(light, 26,30, 27,34, 20,40, 10,41, 9,39, 15,36, 21,36);
    fill(shade, 27,34, 29,36, 25,40, 19,42, 23,39);
    line(deep, 11,40, 13,39, 13,40);
    line(ink, 19,40, 22,39, 22,40);
    line(light, 20,38, 23,37, 24,39);
    fill(shade, 9,43, 19,44, 29,42, 34,40, 31,45, 21,48, 12,46);
    fill(light, 11,46, 19,47, 30,45, 25,49, 18,50, 14,49);
    line(ink, 8,43, 13,45, 21,45, 29,43);
    line(deep, 30,43, 34,41, 36,41);
    fill(ivory, 14,45, 16,45, 15,47);
    fill(ivory, 25,44, 27,44, 26,46);
    line(shade, 18,48, 20,50, 22,48);
  } else {
    const nose = species === 'Gnome' || species === 'Dwarf' ? 21 : 24;
    fill(shade, 26,33, nose,39, 27,40, 28,39);
    line(deep, nose,39, 25,40, 27,40);
    dot(light, nose,38, 2);
    if (species === 'Dwarf') line(deep, 35,41, 38,39, 40,39);
    line(ink, 23,44, 30,44, 32,43);
    dot(light, 26,46, 4);
  }

  const beard = appearance.beardColor;
  const beardShade = shadeColor(beard, -0.42);
  const beardLight = shadeColor(beard, 0.28);
  if (beardStyle === 'Stubble') {
    for (let x = 20; x <= 35; x += 2) {
      dot(beard, x, 48 - Math.floor(Math.abs(27-x)/3));
      dot(beardShade, x+1, 50 - Math.floor(Math.abs(27-x)/3));
    }
  } else if (beardStyle === 'Trimmed' || beardStyle === 'Medium') {
    const tip = beardStyle === 'Medium' ? 56 : 51;
    shape(beard, 20,46, 26,48, 34,46, 32,tip-1, 27,tip, 22,tip-1);
    line(beardLight, 23,48, 25,tip-2);
    line(beardShade, 31,48, 29,tip-1);
  } else if (beardStyle === 'Chevron' || beardStyle === 'Horseshoe') {
    const end = beardStyle === 'Chevron' ? 45 : 50;
    shape(beard, 19,end, 20,43, 25,41, 30,41, 35,43, 36,end, 33,end, 31,44, 24,44, 22,end);
    line(beardLight, 21,44, 26,42, 30,42);
  } else if (beardStyle === 'French') {
    shape(beard, 14,40, 18,43, 26,41, 29,41, 37,43, 41,40, 38,45, 32,45, 27,43, 22,45, 17,45);
    line(beardLight, 19,43, 24,42);
  } else if (beardStyle !== 'None') {
    const tip = beardStyle === 'Long' ? 62 : beardStyle === 'Braided' ? 55 : 53;
    shape(beardShade, 15,37, 22,46, 31,47, 44,36, 44,45, 37,51, 29,tip, 24,tip, 18-jaw,46, 17-jaw,44, 14,38);
    fill(beard, 17,42, 23,48, 32,49, 41,42, 36,50, 27,tip-1, 21,49);
    line(beardLight, 21,47, 25,50, 29,51);
    line(beardShade, 34,48, 30,tip-2);
    if (!dragon) fill(beard, 19,45, 24,41, 30,41, 36,45, 28,43, 24,43);
    if (beardStyle === 'Braided') {
      for (const y of [52,55,58]) {
        shape(beard, 22,y, 27,y-1, 31,y+1, 27,y+4, 24,y+3);
        line(beardLight, 24,y, 27,y+2);
      }
      dot(gold, 24,59, 6,2);
    }
  }
  if (species === 'Orc') {
    for (const x of [19,32]) shape(ivory, x,46, x,40, x+4,45, x+3,47);
  }

  if (hairStyle === 'Buzz cut') {
    shape(hair, 14,27, 15,17, 22,10, 30,6, 40,7, 48,13, 52,21, 50,29, 45,33, 40,20, 33,17, 21,18);
    fill(darkHair, 36,9, 47,14, 51,21, 48,29, 44,26, 42,17);
    for (let x = 20; x < 36; x += 3) dot(sheen, x, 14 - x % 4, 2);
  } else if (hairStyle === 'Afro' || hairStyle === 'Curls') {
    const afro = hairStyle === 'Afro';
    shape(darkHair, 9,30, 7,14, 19,5, 37,4, 52,10, 55,30, 45,34, 39,20, 27,18, 15,24);
    function curl(x: number, y: number, r: number) {
      shape(hair, x-r,y-2, x-2,y-r, x+3,y-r, x+r,y-2, x+r,y+2, x+2,y+r, x-3,y+r, x-r,y+2);
      line(sheen, x-r+2,y-1, x-1,y-r+2, x+2,y-r+2);
      line(darkHair, x+1,y+r-2, x+r-2,y+1);
    }
    if (afro) {
      for (const [x,y] of [[9,28],[8,19],[15,11],[22,7],[32,7],[42,8],[51,12],[55,20],[54,29]]) curl(x,y,7);
    }
    for (const [x,y] of [[14,17],[23,11],[34,9],[45,14],[49,23],[40,19],[29,16],[20,19],[12,24]]) curl(x,y,afro ? 7 : 5);
  } else if (hairStyle === 'Bob' || hairStyle === 'Locs') {
    shape(hair, 9,39, 10,18, 15,10, 25,5, 39,5, 48,10, 54,21, 55,43, 41,45, 40,21, 33,23, 30,18, 28,23, 16,22, 14,40);
    fill(darkHair, 39,9, 48,15, 52,25, 54,42, 43,43, 44,22);
    line(sheen, 15,15, 22,11, 33,10, 37,12);
    if (hairStyle === 'Locs') {
      for (const [x,y] of [[12,38],[17,28],[22,24],[28,21],[34,23],[40,27],[45,45],[51,49]]) {
        const start = 25 + Math.round((x-25)/2);
        shape(hair, start,6, x-3,18, x-2,y, x+1,y, x+2,18, start+4,7);
        line(sheen, start+1,9, x-1,17);
      }
      dot(gold, 49,40, 4,2);
    } else {
      line(sheen, 45,18, 48,26, 48,37);
      line(darkHair, 17,15, 16,21);
    }
  } else if (['Short', 'Long', 'Bun', 'Pigtails'].includes(hairStyle)) {
    const long = hairStyle === 'Long';
    shape(darkHair, 10,30, 11,20, 7,23, 12,13, 19,8, 15,8, 26,4, 36,5, 33,2,
      45,6, 51,12, 55,22, 52,20, 54,34, 50,31, 48,41, 43,34, 40,24,
      34,17, 29,23, 30,18, 19,25, 21,20, 15,25, 14,long ? 40 : 32);
    fill(hair, 10,20, 15,13, 23,9, 20,8, 27,5, 38,7, 36,4, 45,8, 50,14,
      52,22, 47,17, 48,26, 40,21, 34,14, 23,21, 26,16, 13,24, 16,18);
    fill(sheen, 15,16, 23,10, 31,8, 25,12, 26,10, 20,15, 21,12);
    line(sheen, 28,12, 33,9, 31,12);
    fill(sheen, 38,10, 44,12, 47,16, 43,14, 44,16);
    line(darkHair, 37,11, 42,19, 46,22);
    line(hair, 12,24, 13,long ? 36 : 28);
    if (hairStyle === 'Bun') {
      shape(hair, 32,8, 36,1, 45,0, 52,4, 53,10, 47,15, 39,14);
      line(sheen, 36,7, 41,3, 46,3);
      line(gold, 33,8, 40,10, 47,15);
    }
    if (long) {
      shape(hair, 39,20, 46,26, 48,45, 45,56, 44,45, 41,51, 43,36);
      line(sheen, 42,25, 45,33, 45,44);
    }
  } else if (hairStyle === 'Mohawk') {
    shape(hair, 18,19, 16,10, 20,12, 20,4, 24,7, 29,1, 30,4, 42,1, 38,5, 47,6, 42,11, 34,12, 23,22);
    fill(darkHair, 22,19, 32,9, 42,7, 34,11, 23,21);
    line(sheen, 22,14, 25,9, 25,12, 32,6);
  }

  const pointed = ['Elf','Gnome','Orc','Tiefling'].includes(species);
  const tipX = species === 'Elf' ? 63 : 58;
  const tipY = species === 'Gnome' ? 20 : 24;
  if (pointed) {
    shape(skin, 45,31, tipX,tipY, 53,38, 48,41, 45,40);
    fill(shade, 47,33, tipX-3,tipY+3, 51,37, 47,38);
    line(deep, 47,35, 50,32, 54,31);
    dot(gold, 48,40, 2,3);
  } else if (!dragon) {
    shape(skin, 45,32, 49,29, 52,30, 53,34, 50,39, 46,40);
    line(deep, 47,35, 50,32, 50,35, 48,37);
  }
  if (appearance.headwear === 'Headband') {
    shape(secondary, 12,20, 32,17, 51,20, 50,26, 34,22, 12,24);
    line(shadeColor(secondary,.35), 14,21, 32,18, 46,20);
  } else if (appearance.headwear === 'Crown' || appearance.headwear === 'Tiara') {
    if (appearance.headwear === 'Crown') {
      shape('#bc7d32', 11,17, 8,3, 18,11, 26,0, 34,10, 44,2, 45,11, 53,7, 49,19, 28,15);
      fill(gold, 13,15, 11,8, 18,13, 26,3, 32,12, 41,7, 38,15, 28,13);
    }
    shape(gold, 12,17, 23,18, 27,15, 32,18, 49,17, 32,21, 27,24, 22,20);
    shape(secondary, 24,19, 27,17, 30,19, 27,22);
    dot(ivory, 26,18, 2);
  } else if (appearance.headwear === 'Hood') {
    shape(fold, 6,49, 5,22, 10,10, 24,2, 41,2, 53,10, 58,23, 58,45, 50,54, 43,49, 48,28, 40,19, 29,14, 17,20, 12,34, 15,47);
    fill(cloth, 7,42, 7,23, 13,10, 25,3, 40,3, 52,11, 56,24, 51,21, 54,40, 48,48, 50,27, 40,16, 29,12, 16,18);
    line(trim, 10,22, 17,12, 26,6, 37,5);
    line(secondary, 9,32, 16,17, 29,11, 44,18, 51,27);
  } else if (appearance.headwear === 'Wizard hat') {
    shape(cloth, 2,22, 12,16, 20,4, 39,0, 54,5, 42,6, 50,16, 62,22, 52,25, 30,20, 10,25);
    fill(fold, 38,4, 48,16, 59,22, 51,23, 29,18);
    shape('#75472e', 13,15, 17,11, 43,9, 48,14, 30,14);
    shape(gold, 24,10, 30,9, 31,14, 24,15);
    dot(fold, 26,11, 3,2);
    line(trim, 5,22, 18,17, 30,16);
  }
  if (appearance.eyewear === 'Round glasses') {
    line(ink, 26,31, 29,31);
    line(ink, 41,31, 47,29);
    for (const x of [20,35]) {
      line(ink, x-6,29, x-3,26, x+3,26, x+6,29, x+6,34, x+3,37, x-3,37, x-6,34, x-6,29);
      line(gold, x-5,34, x-3,36, x+3,36, x+5,34);
      line(ivory, x-4,30, x-2,28);
    }
  }
  if (dragon) {
    shape(shade, 44,30, 61,24, 55,32, 62,34, 54,37, 55,42, 45,39, 48,35);
    line(light, 47,31, 57,27, 51,34, 58,34);
    line(deep, 47,37, 51,34, 53,39);
  }
  return pixels.concat(hornPixels(appearance, 'portrait'));
}
