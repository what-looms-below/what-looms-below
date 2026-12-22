import { pixelArt, shadeColor } from './pixel-art.ts';
import type { SpriteAppearance, PixelRect } from './sprite.ts';

const ink = '#231b29';
const ivory = '#fff2d6';
const gold = '#edba62';

/** Original 64×64 bust, lit from the upper left. Coordinates are x,y pairs. */
export function facePixels(appearance: SpriteAppearance): PixelRect[] {
  const { species, gender, hairStyle, beardStyle, characterClass, skinColor: skin, hairColor: hair, outfitColor: cloth } = appearance;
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
  if (characterClass === 'Fighter') {
    shape('#607785', 32,63, 36,56, 46,49, 54,50, 61,55, 63,63);
    fill('#afc5c6', 35,62, 38,56, 46,50, 53,51, 57,54, 48,54, 41,57);
    line(ivory, 38,56, 46,50, 52,51);
    line(ink, 42,63, 48,57, 58,57);
    line(gold, 44,63, 49,58, 57,58);
    dot(gold, 38,60, 2,2);
  } else if (characterClass === 'Rogue') {
    shape('#6d2839', 17,48, 31,53, 50,44, 53,52, 45,57, 22,63, 16,55);
    fill('#b54a50', 18,50, 31,55, 49,46, 45,51, 26,59);
    line('#ee9169', 21,53, 29,56, 39,52);
  } else {
    shape('#52704c', 32,62, 38,53, 53,46, 48,56, 41,61);
    fill('#a9c77c', 34,60, 39,54, 50,48);
    shape(gold, 25,59, 30,55, 35,59, 30,63);
    dot('#27594e', 29,58, 3,3);
  }

  // Jaw width and chin vary independently of the hairstyle.
  const jaw = (broad ? 3 : 0) + (masculine ? 2 : feminine ? -1 : 0);
  shape(shade, 14,25, 16,17, 22,10, 29,7, 39,8, 47,13, 51,22, 49,36,
    42+jaw,45, 31+jaw,52, 25-jaw,52, 17-jaw,44, 14,36);
  fill(skin, 15,25, 17,17, 23,10, 31,8, 39,10, 44,16, 43,33, 39+jaw,43, 30,50, 25-jaw,51, 18-jaw,43, 15,36);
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

  // Far eye is foreshortened. Leave a bright catchlight against the iris.
  for (const x of [17,30]) {
    const width = x === 17 ? 6 : 9;
    const top = masculine ? 31 : feminine ? 29 : 30;
    const iris = x + (x === 17 ? 1 : 2);
    fill(shade, x-1,top, x+2,top-3, x+width,top-2, x+width,top+2, x,34);
    fill(ivory, x,top+1, x+width-1,top, x+width-2,33, x+2,34, x,33);
    dot(ink, iris,top, 4,35-top);
    dot(dragon || species === 'Tiefling' ? gold : '#448681', iris+1,33, 2,2);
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
    shape(shade, 24,34, 32,36, 39,42, 34,47, 19,47, 13,43, 14,39);
    fill(light, 15,40, 24,35, 31,37, 33,40, 21,42);
    dot(ink, 17,40, 2); dot(ink, 25,39, 2);
    line(ink, 15,43, 24,45, 35,43);
    for (const x of [35,39,43]) line(deep, x,38, x+1,40, x+3,37);
  } else {
    const nose = species === 'Gnome' || species === 'Dwarf' ? 21 : 24;
    fill(shade, 26,33, nose,39, 27,40, 28,39);
    line(deep, nose,39, 25,40, 27,40);
    dot(light, nose,38, 2);
    if (species === 'Dwarf') line(deep, 35,41, 38,39, 40,39);
    line(ink, 23,44, 30,44, 32,43);
    dot(light, 26,46, 4);
  }

  if (beardStyle !== 'None') {
    const tip = beardStyle === 'Long' ? 62 : beardStyle === 'Braided' ? 55 : 53;
    shape(darkHair, 15,37, 22,46, 31,47, 44,36, 44,45, 37,51, 29,tip, 24,tip, 18-jaw,46, 17-jaw,44, 14,38);
    fill(hair, 17,42, 23,48, 32,49, 41,42, 36,50, 27,tip-1, 21,49);
    line(sheen, 21,47, 25,50, 29,51);
    line(darkHair, 34,48, 30,tip-2);
    if (!dragon) fill(hair, 19,45, 24,41, 30,41, 36,45, 28,43, 24,43);
    if (beardStyle === 'Braided') {
      for (const y of [52,55,58]) {
        shape(hair, 22,y, 27,y-1, 31,y+1, 27,y+4, 24,y+3);
        line(sheen, 24,y, 27,y+2);
      }
      dot(gold, 24,59, 6,2);
    }
  }
  if (species === 'Orc') {
    for (const x of [19,32]) shape(ivory, x,46, x,40, x+4,45, x+3,47);
  }

  if (hairStyle === 'Short' || hairStyle === 'Long') {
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
  if (dragon || species === 'Tiefling') {
    for (const x of [16,49]) {
      const d = x === 16 ? -1 : 1;
      const tip = dragon ? 6 : 1;
      shape('#a17156', x-3*d,16, x+5*d,11, x+9*d,tip, x+10*d,14, x+6*d,21, x,24);
      fill(ivory, x-2*d,16, x+6*d,11, x+9*d,tip+3, x+7*d,14, x,19);
      line(deep, x+d,14, x+7*d,17);
      line(ink, x,20, x+5*d,21);
    }
    if (dragon) shape(skin, 45,32, 61,27, 55,34, 59,35, 46,41, 49,35);
  }
  return pixels;
}
