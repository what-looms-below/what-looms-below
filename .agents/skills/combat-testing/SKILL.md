---
name: combat-testing
description: Implement, troubleshoot and verify turn-based combat features using the game's combat arena and automated tests.
---

# Combat and arena verification

Before creating or reviewing art, read ART-BIBLE.md. Check enemy silhouettes, attack poses, idle and travel against the arena floor and overlays.

1. Inspect `src/icarel/battle.ts`, relevant combat modules, `src/arena.ts`, `tests/` and README combat sections. The arena uses the in-game battle panel and combat behavior; confirm current implementation rather than assuming a test-only rule.
2. For SRD-derived mechanics also read `skills/srd-rules/SKILL.md`. Keep turn state and rules separate from the interface where practical. Verify interactions with movement, actions, reactions, turns and conditions as relevant.
3. Add deterministic tests for successful and blocked actions, timing boundaries and interactions. Use controlled rolls where existing tests support them. The README documents `node --experimental-strip-types --test tests/*.test.ts` for supported Node versions.
4. Exercise a representative scenario in Dev tools > Arena, including setup, combat and restart when applicable. Check keyboard and pointer access, readable logs, appropriate visibility of player versus enemy information, and reduced motion. The shared arena conversation requested concise enemy action logs and distinguishable player/opponent names; preserve these preferences where relevant.
5. Run `npm run check` and `npm run build` for code changes, and report any untested scenario or blocked check.

For every new or revised enemy, verify its looping idle animation in arena setup and during other actors' turns, and a distinct movement animation during tile-to-tile travel. A flying enemy hovers at idle and flies during movement; grounded creatures use their appropriate gait. Check shadow alignment, stable logical tiles, smooth motion and readable reduced-motion poses. An enemy is not complete if either animation is missing.

When changing targeting and initiative UI, retain the established direct battlefield and portrait targeting, cancellation without spending the action, bidirectional portrait/tile highlighting, and movement route previews where applicable. Show enemy health as a bar without exposing exact enemy HP, AC, modifiers or dice calculations in tooltips or narrative logs; the player's exact HP remains visible. Confirm current design in code and README before altering it.
