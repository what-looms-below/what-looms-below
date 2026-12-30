---
name: character-creator
description: Change or verify the level-one character creator, character choices, portraits and LPC overworld sprites.
---

# Character creator

Before creating or reviewing art, read ART-BIBLE.md. Inspect concept-art/player-studies.png. Preserve anatomy, fastenings and dyes across portrait and body.

1. Read the character creation and art direction sections of `README.md`; inspect relevant `src/` rules, guides, views, sprite modules and tests. For rule changes also read `skills/srd-rules/SKILL.md`.
2. Keep rules and choice validation separate from rendering. Check dependencies between species, class, background, spells, equipment and scores; preserve valid selections when navigating backward and invalidate dependent choices when necessary.
3. Verify saved-character and JSON behavior when changing the model. Check both portraits and overworld sprites when changing appearance; use `public/sprite-credits.txt` and the pinned LPC generator workflow for assets and licenses.
4. Add targeted tests for changed choices, constraints and dependent resets. Exercise the affected creation flow with keyboard and pointer, and check responsive layout and reduced motion as relevant. Update the README when behavior changes.
5. Run `npm run check` and `npm run build` for code changes.
