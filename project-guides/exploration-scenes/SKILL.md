---
name: exploration-scenes
description: Build and verify background-specific starts, rotating interiors, fixed landscapes, NPC interactions and environmental animation in What Looms Below. Use for the Acolyte chapel, garden and bay.
---

# Exploration scenes

Read AGENTS.md, ART-BIBLE.md and the relevant README sections. Use the game-art, camera, pixel-levels and level-and-dialogue guides under .agents/skills as appropriate. Inspect the active renderer before assuming the level editor owns a scene. For the chapel, read [Acolyte route](acolyte.md) for the setting and review steps.

## Plan the route

1. Trace the selected background from character creation through src/starting-level.ts. Preserve other starts, the fallback and direct preview URLs. Test through character creation as well as direct entry.
2. Record arrivals for both directions of every connection. Keep a safe step between spawn and automatic return. Make paths lead somewhere. Close unused passages with masonry, rocks or vegetation and matching collision. Show an intentionally locked door as locked and keep its approach reachable.
3. Use a single world layout. Keep movement, collisions, interaction distances and camera projection independently testable. Derive visual footprints and collision from the same measurements. Check the full depth of perpendicular furniture at corners and leave room for the actor beside it.

## Construct and rotate the scene

- Scale the hero against the threshold, furniture and window sill. Trace shared walls on both plans before placing exterior windows. Give doorframes a visible lintel top and jamb on both sides of a camera turn. Align doorframes, shelves and banners to projected wall tangents. Place props using their ground contact points. Cut away near walls. Fade foreground objects that hide the player, applying opacity to the complete object including its highlight.
- Draw in depth order. Clip distant scenery and near foliage to the window panes with different parallax. Keep the frame, shutters and hanging fabric behind freestanding furniture. Give cabinets side panels, tops, contact shadows, recessed contents with visible page blocks, bindings and raised ornaments, shelf lips and varied books and ornaments. Check both wall slopes and every corner. Back transparent trim continuously to avoid masonry gaps. Match openings and roof materials between interiors and exterior views. Clip lighting to the room silhouette.
- Project world facing on every quarter turn. Inspect the source direction of each front and rear sprite row separately. Keep desks, writers and quills together. Turn asymmetric sculptures with their thickness visible while round plinths stay grounded. Keep floor inlays and mats fixed in the world.
- For a fixed landscape keep paths, dynamic actors and ambient effects separable. Draw water and light before actors. If a silhouette is painted into the background, mask it throughout the entire animation cycle and cover the idle pose cleanly during conversation.

## Interaction and motion

- Match Icarel proximity highlights and contextual prompts. Avoid permanent floating key markers. Use the same name in the prompt and dialogue. Preserve keyboard, touch and pointer navigation, portrait, player-name substitution, close and reopen behavior.
- Turn available speakers toward the approaching player on dialogue open. Restore the idle pose on dismissal. Repaint on both events even when ambient animation is paused. Keep workers attached to their tasks.
- Animate readable actions around stable pivots. Keep quill tips on pages, sleeves at shoulders and feet planted. Anchor fronds to trees, follow the channel with flowing water and confine surf, reflections and clouds to the correct surfaces. Provide a clear reduced-motion pose.
- Verify the route in both directions. Compare all four indoor views at gameplay size and a tall viewport. Check overlap at doorways, corners, windows and NPCs. Compare several stationary frames for intended motion and stable silhouettes. Follow any watercourse to the frame boundary and check continuity where it flows offscreen. Repeat with reduced motion. Add regression tests, run the project checks and verify relative asset paths.
