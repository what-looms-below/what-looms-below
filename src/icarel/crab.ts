import type { Point } from './map.ts';

// Poses are visual only. Keep the shell the same apparent size as the legs unfold.
export function crabPose(home: Point, player: Point, time: number) {
  const distance = Math.hypot(home.x - player.x, home.y - player.y);
  const frame = distance < 2 ? 2 : distance < 4 ? 1 : 0;
  const moving = frame === 2 && time > 0;
  const step = moving ? Math.sin(time * 4 + home.x + home.y) * .28 : 0;
  // Tie the stride to distance so planted legs reverse as the crab turns.
  const stride = moving ? Math.round(step * 28) : 0;
  return { x: home.x + step, y: home.y - step, frame, width: frame === 2 ? 32 : 26, stride };
}
