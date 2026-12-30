---
name: level-and-dialogue
description: Build or modify Icarel scenes, level-editor behavior, NPCs, dialogue, maps and scene transitions.
---

# Levels and dialogue

Before creating or reviewing art, read ART-BIBLE.md. Check NPC occupation silhouettes, portrait framing and route visibility from all camera turns.

1. Read the level editor and exploration sections of `README.md`, then inspect relevant `src/editor/`, `src/icarel/` modules and scene JSON. Respect existing worldbuilding; ask before inventing substantial story or mechanics.
2. For editor changes preserve existing versioned import/export formats, scene links, spawn positions, undo behavior and playtest workflow where applicable. Check keyboard controls and both top-down and isometric views.
3. For NPC dialogue inspect the existing dialogue model, Chief Gourd's content, choice navigation, state and scene transitions. Preserve behavior when closing or revisiting dialogue and ensure mouse, touch and keyboard use remain practical.
4. Add regression tests for changed models, serialization, transitions and dialogue branches. Playtest the affected scene and validate movement, collision, visible depth ordering and entrances where relevant. Update the README for changed behavior.
5. Run `npm run check` and `npm run build` for code changes.

The requested editor workflow includes live placement previews in both views, resizing with crop warnings and undo, camera rotation, zoom and pan, and fitting even large levels into view. Test affected controls at representative map sizes and camera angles; confirm current limits in the code.
