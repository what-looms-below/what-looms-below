---
name: game-art
description: Create or integrate concept art, pixel art, sprites, animation sheets and visual assets for What Looms Below.
---

# Game art

Read ART-BIBLE.md before generating or reviewing art. Use its examples for visual direction. Treat current renderer sizes as compatibility details and retain higher-resolution originals.

For detailed camera planning use `skills/wlb-concept-art/SKILL.md`; for assets and editable maps use `skills/wlb-pixel-levels/SKILL.md`. Those guides and their helpers were recovered from earlier project work; verify their implementation-specific details against the current checkout.

1. Establish use, subject, style, view, dimensions, animation frames, transparency and reference assets from the request and existing game. Ask about essential missing creative decisions; do not invent major story or mechanics.
2. Inspect README art direction, relevant scenes and assets in `concept-art/`, `public/icarel/`, `src/icarel/` and the sprite code. Existing concept images are visual references, not an unconditional template for every asset.
3. Use the available image-generation tool for image creation and edits. For game-ready pixel assets specify pixel scale, silhouette, direction, sheet layout and transparency as needed. Verify actual dimensions and frame alignment rather than assuming them.
4. Inspect the output at native size and in context. Verify transparency, frame order, animation, scale, camera angles, depth ordering and readability as relevant. Match the renderer's atlas and sprite conventions; avoid smoothing pixel art. Revise defects before integration.
5. Keep useful source concept art when appropriate, put runtime assets in the established location and update atlas or drawing code. Confirm the production build includes referenced assets and relative paths work under the Pages subpath. Document third-party provenance, licenses and attribution in `public/sprite-credits.txt` or appropriate credits.
6. For character sprites inspect the LPC workflow and `scripts/prepare-sprite-generator.mjs`; follow upstream asset licenses and credits. The generator is a separate tool and its edits do not automatically change game characters.

## Enemy animation requirements

- Every enemy must have a looping idle animation and a distinct movement animation before it is considered complete. Match locomotion: walkers step, crawlers crawl, and flying creatures hover at rest and fly when moving. A static image translated across tiles is not a movement animation.
- Use a stable body pivot and separate ground shadow. Keep silhouettes, compact color ramps and deliberate color blocks readable at native gameplay size; avoid noisy details. Test each frame against the arena and nearby heroes.
- Synchronize movement frames with combat motion progress and idle frames with the scene clock. Keep animation visual only, preserving logical positions, targeting, depth sorting and movement costs. Provide a representative still idle pose in reduced-motion mode.

For Icarel, maintain the tropical fantasy look: ocean and islets to the east, jungle and farms to the west, timber and thatch with brightly painted details. Preserve a shared world layout across camera views. Give objects visible volume, attachment and contact shadows; flat floor coverings are the exception. These are local direction and need not constrain other locations.
