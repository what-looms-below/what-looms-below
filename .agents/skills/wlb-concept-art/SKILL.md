---
name: wlb-concept-art
description: Design original What Looms Below concept art, GBA-style exploration scenes, tactical battle mockups and matching quarter-turn views from a shared layout. Use for visual development and camera studies. For playable content or editor imports use wlb-pixel-levels.
---

# Concept art for What Looms Below

This guide and its helper were recovered from the earlier project workflow. Check paths, camera behavior and current project conventions before applying implementation-specific details. User instructions take precedence.

Start with the requested deliverable. For a mood painting, go straight to composition. For a repeat location, inspect the supplied frame and any relevant local concept-art/<location>/ files first. The optional Icarel references are exploration.png, market-battle.png and pixel-art/view-1.png through view-4.png. Use the corrected spelling Icarel. Preserve the user's latest revisions across filenames, captions and artwork.

## Depth for every asset

Give every generated asset readable volume at gameplay size. Only surfaces that lie flat on the floor, such as rugs and mats, may be flat. Show thickness, exposed top and side faces, directional highlights, shaded edges and contact shadows. Model supports and their contents separately. Shelves project from walls, objects sit on the planks and tools stand proud of their boards. Anchor hanging pieces to their brackets. Keep depth, attachment points, occlusion and ground contact consistent through all four camera turns. Inspect both visible sides at native scale and correct any object that reads as a pasted image.

## Establish the shot

- Compose for the elevated game camera. Pick a focal landmark, one readable route and a secondary detail that gives the place a purpose. Test the silhouette of a hero at gameplay size. Keep exploration open. For a tactical study, align grid lines to floors, stairs and landings and reveal cover, height changes and viable paths. Only show UI the brief calls for.
- For Icarel, keep ocean and distant islets east, jungle and coconut or banana farms west. Shape the village with rough timber, thatch, painted shutters and doors. Contrast warm sand with cool foliage shadows and bright water. Treat this as local geography, not a template for every region.
- Match the original GBA-inspired look with compact color ramps, deliberate stepped edges, clear silhouettes, clustered highlights and consistent pixel density. Use original designs. When references are requested, study scale and shading from the specified sources, including the [GBA gallery](https://www.spriters-resource.com/game_boy_advance/). Do not lift sprites. Check a small preview before adding finer texture.
- Use image generation for new illustrated concepts. Anchor subsequent artwork to the approved image, palette and light direction. Request distinct front, side and rear features for asymmetric scenery. Keep labels outside the artwork.

## Keep camera views consistent

For “the same scene” record a single world plan before rendering. Give each landmark, actor, cover piece, stair end and dock edge a stable id, tile position, elevation and footprint. Record facing, action frame and sun direction in world space. Keep the same moment, zoom, target and crop across shots. Resolve missing rear details once.

Use [scripts/views.mjs](scripts/views.mjs) from the game root with Node 22.18+ to project a JSON plan using the actual game camera. Pass the absolute script path in place of SCRIPT.

```json
{"focus":{"x":5,"y":4,"z":0},"items":[{"id":"hero","x":5,"y":4,"z":0},{"id":"hut","x":2,"y":3,"z":1,"facing":"east"}]}
```

```sh
node --experimental-strip-types SCRIPT plan.json
```

The output gives foot anchors relative to the frame center in native pixels, sorted back to front. Apply a single scale to every frame. For exact matches, compose all views from these anchors and shared terrain geometry using directional art. Four independently generated images can drift. Rotate the camera only. Swap visible faces at each quarter turn, preserve doors and handed details, and keep actors planted. A flattened image rotated in screen space loses height.

Check the default view and A once especially for a boat incorrectly drawn over the dock. Check the other two for reversed occlusion. Inspect the hero behind buildings, roof clearance, contact shadows, cover and ramp continuity. If a silhouette hides critical information, include an optional cutaway while preserving the original plan.

Deliver the requested images at matching dimensions. For a comparison, pair labeled views with an optional local switcher modeled on concept-art/icarel/pixel-art/camera.html. Support A/E and arrow keys. Keep the plan beside reusable studies so the next pass can recover positions and sprite requirements. Only describe a layout as exact if verified. Keep concept studies separate from game assets and release work.
