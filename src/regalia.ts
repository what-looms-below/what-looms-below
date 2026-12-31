// Keep the chosen dye at the midpoint. Sun-facing planes pick up gold,
// while the deepest folds share a little violet with neighbouring materials.
export function ramp(dye: string, amount: number) {
  const target = amount < 0 ? [32, 18, 54] : [255, 224, 158];
  const strength = Math.abs(amount);
  return '#' + target.map((value, i) => {
    const channel = parseInt(dye.slice(1 + i * 2, 3 + i * 2), 16);
    const end = amount < 0 ? Math.min(channel * .6 + value * .4, value) : Math.max(channel, value);
    return Math.round(channel + strength * (end - channel)).toString(16).padStart(2, '0');
  }).join('');
}
