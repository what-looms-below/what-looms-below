---
name: wlb-pixel-levels
description: Turn a What Looms Below concept image, camera plan or written idea into reusable pixel art props, terrain, or playable maps for the game's level editor. Use for sprite atlases, palette integration, level JSON and multi-scene playtesting.
---

# Build assets and editable levels

Before creating or reviewing art, read ART-BIBLE.md. Keep paths quiet and texture clustered along edges. Check actor contrast from each camera.

This guide and its helper were recovered from the earlier project workflow. Atlas dimensions, catalog entries, available surfaces and other implementation details below are historical examples; inspect the current code and assets before relying on them.

Read AGENTS.md and the Level editor section in README.md. Work from the current checkout. The paths below describe the Icarel implementation. Check the actual types and loaders before editing. Match scope to the request. An asset can be delivered independently, a map using existing art can ship as JSON alone, and a new object kind needs implementation before a map can reference it.

## Depth for every asset

Give every generated asset readable volume at gameplay size. Only surfaces that lie flat on the floor, such as rugs and mats, may be flat. Show thickness, exposed top and side faces, directional highlights, shaded edges and contact shadows. Model supports and their contents separately. Shelves project from walls, objects sit on the planks and tools stand proud of their boards. Anchor hanging pieces to their brackets. Keep depth, attachment points, occlusion and ground contact consistent through all four camera turns. Inspect both visible sides at native scale and correct any object that reads as a pasted image.

## Translate the design

Inspect the image, shared plan or brief. Identify the walking surface, blocked bases, overhangs, height bands, stairs, entry, routes and reusable pieces. Reuse an existing footprint or atlas cell where appropriate. Preserve world positions across camera turns. For a concept plan, translate the whole layout to the editor origin and record any rounding or scale changes. An elevated image alone does not determine hidden geometry. Explain meaningful assumptions. Avoid adding story, combat or dependencies without direction.

## Reusable pixel assets

- Enemy assets require both a looping idle animation and a distinct locomotion animation, with consistently aligned frames and a separate shadow. Flying enemies hover in their idle pose. Inspect the loops at native gameplay size and verify their use in the arena; honor reduced motion with a still pose.

- Inspect public/icarel/houses.png and scenery.png and compare with a hero in the running game. Create original art in the same pixel scale with compact color ramps, clean transparent margins and a grounded base pivot. Keep terrain, cast shadows, animation and characters separable. Avoid baking grid lines or UI into art. Save editable source frames separately from packed art where useful. Document third-party attribution.
- Inspect src/icarel/map.ts and scene.ts for projection, sprite and drawSprite. The tile is currently 56 by 28 pixels with 28 pixels of rise. Design to displayed width, independent of atlas resolution. Match base offsets and keep silhouettes within cells. Keep asymmetric fronts, sides and backs consistent across all four angles. Mirror only when visually accurate. For moving foliage pivot at the roots and honor reduced motion.
- Check cell indices before packing. Both current sheets are 1254 square. Houses use 2 columns of 627 pixels, hall 0/1 and house 2/3. Scenery uses 3 columns of 418 pixels, palm 0, banana 1, bush 2, stall 3/5, well 4, boat 6, crates 7 and tree 8. Both sheets are full. Preserve existing mappings. For expansion account for hardcoded column counts and CSS percentage positions in the palette. Verify all cells after packing.
- For a new kind, trace Kind, Prop, props, catalog and ObjectKind. The editor currently uses props.find for dimensions in src/editor/level.ts and isometric.ts. For independent assets extract shared kind metadata for width and collision radius and update callers so the kind works without adding an unwanted village placement. Keep old saved ids working. Register the art and directional lookup in the game and check src/editor/{palette,board,overview,isometric}.ts for icons, placement previews, hit targets and all zoom levels. Respect relative paths from both the game and dev-tools.
- A PNG alone cannot be imported as a new editor brush. When editor use is requested, verify picking, placing, erasing, undoing, exporting and reimporting the asset. For asset-only delivery identify any remaining integration work. For a new surface trace the Surface type, validation, palette, 2D and overview colors, terrain drawing, height and navigation together.

## Editable levels

Use src/editor/level.ts (example, validate, compile) and project.ts (readProject) as authority. Produce actual JSON files for Import JSON. Keep the built-in Icarel map unchanged unless requested. A minimal single scene looks like this.

```json
{"version":1,"name":"Palm landing","width":8,"height":6,"spawn":{"x":2,"y":3},"areas":[{"x":0,"y":0,"width":3,"height":2,"surface":"grass","z":0}],"walls":[],"objects":[{"kind":"palm","x":1,"y":1}]}
```

- Use zero-based integer coordinates from top left. Dimensions are 1–500 per axis. Start with implicit sand at z 0. Paint ordered rectangles with x, y, width, height, surface and z. Later areas win. Current flat surfaces are grass, sand and pier at heights 0–4. A pier is walkable. Water is not a valid paint surface. Hidden walls block movement without drawing water.
- Stairs use surface "stairs", low, high and uphill (left, right, up or down in plan space) instead of z. Match both landings and allow at least one tile per height step. Check walking with continuous movement since tile centers alone can misrepresent a slope.
- Use only current catalog kinds. The decorative boat is excluded. Treat collisions as footprints, not single occupied tiles. Keep spawn, NPCs and link destinations accessible. Inspect dialogue.ts and validateDialogue before authoring NPCs. Keep each collection within the validator limits.
- For connected scenes use version 2 with active and scenes, each scene a version 1 level. Links are {x,y,to} using zero-based scene indices. Check arrival at the destination spawn and intended return routes.

## Verify and hand off

Run [scripts/check-level.mjs](scripts/check-level.mjs) from the game root using its absolute path for SCRIPT and Node 22.18+.

```sh
node --experimental-strip-types SCRIPT map.json
```

This uses the real importer and checks JSON round trips. It cannot prove route reachability or visual quality. In dev-tools/level-editor.html import the result, inspect both views, rotate with A/E and playtest with ZQSD. Check spawn, ramps in both directions, narrow passages, doorways, depth order, hidden walls, links and camera turns. Reopen an export and compare. For code changes add relevant regression tests, run npm run check, node --experimental-strip-types --test tests/*.test.ts and npm run build. Keep game code separate from personal tools. Deliver the requested files, preview and import instructions. State which checks ran and whether a modified editor build is needed.
