# What Looms Below

A TypeScript browser RPG in development.

## Explore Icarel

Select **Explore Icarel** in the character creator or open `?icarel` on the game URL. The prototype uses the character saved in this browser on the same origin, or the starter Fighter if there is no save. Walking does not change your save.

Use **ZQSD** or the **arrow keys** to move relative to the screen, **A / E** to rotate in quarter turns, and **G** to toggle the grid. Touch controls appear on small screens and touch devices. Hold two directions together to walk along a grid edge. The two stairways lead to the hall and the cottage. You can also walk out onto the pier.

At the cottage above the short stairs, approach Chief Gourd and press **E** or tap his name to talk. While a name is visible, use the on-screen clockwise button to rotate right. Choose a reply with the arrow keys and Enter, or click it. Backspace returns to the previous uncommitted choice or closes the conversation. Escape closes it immediately. After accepting, close the conversation and press **F** or tap **Chief's House** near the cottage. A mint outline marks nearby entrances, including the doormat when the camera hides the door. Walk to the stair rail on the right and use **F** to enter **Coconut Storage**. After defeating the crabs, use **F** at the stairs to go back up and at the woven doormat to return to Icarel. The quest and greeting persist between scenes until you reload or leave the game.

### Coconut Storage battle

Entering the cellar starts a fresh encounter. The hero rolls a d20 plus their Dexterity modifier and adds proficiency with Alert. The coconut crabs share a d20 roll and take individual turns in map order. The hero wins ties. Portraits on the left show initiative order from top to bottom. A gold frame and arrow mark the current turn, matching the gold ring on the map. A health bar beneath each portrait shows remaining HP. Only your portrait shows current and maximum HP as numbers. Hover over a portrait or a character on the map to highlight the portrait and the occupied grid tile in mint. You can also Tab through the portraits. The bottom bar shows the round, active participant and remaining movement.

The grid stays visible during battle. Mint tiles show every destination within your remaining movement. Hover over one to preview the route in gold. Each dot marks a 5-foot step. Click or tap a tile to walk there, or press a direction once per step. Press two directions together to follow a grid edge. Diagonal steps also cost 5 feet and require both sides of the diagonal to be clear. Select **End turn** even if you have movement left. Each crab follows a shortest available route toward you, moving up to three squares and stopping beside you. A coconut crab is a Small Beast with AC 10, 5 HP and speed 15 ft.

Choose a weapon in the bottom bar. The first weapon in your class kit is equipped by default, followed by any background weapons. If you took only gold, use an unarmed strike. The numbers next to a weapon show the attack bonus and damage. Versatile weapons use two hands when possible. A thrown spear uses a d6. Bows and thrown weapons use range and disadvantage at long range or when threatened. Ammunition, thrown weapon inventory, cover and weapon mastery effects are not tracked.

Select **Attack** before or after moving to highlight all enemies in range. Click or tap a highlighted enemy on the map or its orange portrait in the initiative list, or use Tab and Enter. Press **Escape** or select **Cancel** to return to movement without spending your attack. A miss also spends the attack. The die shows the natural roll. The **Battle log** in the upper right groups attacks by round. Each entry names the attacker, target and weapon, gives the final roll including modifiers, and describes the outcome without revealing enemy stats. Crabs attack adjacent heroes with Claw (STR 6, +0 to hit, 1d4−2 damage, minimum zero). At zero HP a combatant leaves the encounter. Defeat all crabs to walk freely, or choose **Retry** after a defeat to reset positions and HP and roll initiative again. Combat does not overwrite your saved character.

The canvas renderer projects a shared 3D terrain map and depth-sorts directional 2D sprites. The village sprite sheets in `public/icarel` were generated for this project from the Icarel concept art. The hero uses the same credited LPC assets as the character creator.

Trees sway and waves move while the village is visible. Enable reduced motion on your device to stop these animations.

**Definitely Our Town** starts on your first move, view change, or click in Icarel. Use the music button to pause or resume. The browser remembers your mute setting. The introductory section plays once, then the track repeats from its embedded loop point.

Original music by [Marllon Silva (xDeviruchi)](https://www.youtube.com/xdeviruchi), from the [16-Bit Fantasy & Adventure Music Pack](https://xdeviruchi.itch.io/16-bit-fantasy-adventure-music-pack). The track is licensed for use in the game. Do not redistribute it as standalone music.

## Character creation

When a group requires distinct choices, selecting an option disables it in the other dropdowns. Clear or change the selection to free it again. Wizard spellbook and prepared spell choices remain separate.

Create a level 1 character from any of the twelve SRD classes using the nine species and four named backgrounds in the SRD. The creator covers general information, species and appearance, class and skills, origin, ability scores, and level-one class choices. The species step includes a 64×64 face portrait in an 80×80 pixel frame alongside the overworld sprite with controls for gender, skin and eye colors, independent hair and facial hair styles and colors, headwear, round glasses, and two outfit colors. Both sprites reflect the chosen species and class. Step 2 explains heritage choices before the visual editor. Size follows species automatically. Portrait backgrounds and frames follow species and lineage unless you choose one of five generic themes. Choose Automatic to follow lineage again. Navigate back to revise earlier choices. The resulting character is saved in this browser's local storage and can also be downloaded as JSON. Saving a new character replaces the previously saved character on that device.

Step 3 shows a short example and the usual ability check for each chosen class skill. Compare the class equipment packages and the gold-only option side by side.

Step 4 explains background gear, languages, gaming sets and Magic Initiate spells. Step 5 previews scores after background increases, including modifiers, trained skills, saving throws and starting hit points. Monks finish on Step 5. Classes with remaining level 1 choices continue to Step 6. Each choice shows a short scene and its level 1 rules. Weapon lists show mastery properties, Rogue Expertise lists trained skills, and spellcasters see attack bonuses, save difficulty and slot recovery.

The creator records starting equipment and class and species features; it does not yet provide an equipment shop, a complete interactive character sheet, custom backgrounds, or level advancement. Rolled ability scores use four dice with the lowest discarded; rolls can be rerolled or swapped between abilities.

Each background shows its feat, eligible ability increases, and proficiencies. When using point buy, the ability step tracks the points spent and remaining and warns when the 27-point budget is exceeded.

The opening oracle asks for a name (default “Intrepid Hero”). Each card shows three full-body overworld sprites starting at random points in the Step 2 walk cycle. Pause and Walk control the animation, which starts paused with reduced motion enabled. Hover or focus a card to hear about life on Tewse. Select it to read the level 1 rules, then confirm your species, class and background in turn. On touchscreens the same lore appears with the rules. Back revisits the previous choice. General returns to the name prompt. Only confirming a different choice resets its dependent fields. The oracle artwork was generated for this project with OpenAI image generation.

## Art direction

Combat uses idle, walking and attack animations for both sides. Reduced motion skips those animations. The overworld preview uses four-direction walking sheets from the bundled Universal LPC generator. Gnomes and Halflings are shorter, Dwarves are shorter and broader, Goliaths are taller, and Elves are slimmer. Select an arrow to change direction or pause the walk to inspect a pose. The preview starts paused when reduced motion is enabled. Dragonborn and Tieflings can choose swept-back, upright or curled horns. The primary color dyes the shirt or tunic. The secondary color dyes the pauldrons, scarf, or cloak, depending on class. Changing class updates default colors and keeps custom dyes. Headwear and glasses can be combined. See the [artwork credits](public/sprite-credits.txt) for artists, licenses and modifications. The original face portraits take inspiration from the [Final Fantasy Tactics Advance portrait sheet](https://www.spriters-resource.com/game_boy_advance/fftacticsadv/asset/10395/). Gender changes the portrait’s jaw, eyes and brows and defaults to Neutral. All hair and beard styles remain available.

## Rules reference

Character rules are based on the [System Reference Document 5.2.1](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf). Consult this document when implementing rules.

This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

## Development

Install a current Node.js LTS release, then run:

```sh
npm install
npm run dev
```

The Dev tools page links to a self-hosted copy of the [Universal LPC Spritesheet Character Generator](https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator). The first development or production build downloads a pinned upstream revision, installs its build dependencies, and builds its artwork catalog. This requires Git, internet access, and Node.js 22.19 or later; subsequent builds reuse the generated copy. The generator runs locally in the browser once deployed. To refresh the local copy, remove `public/lpc-generator` and rerun the build.

The generator's code is GPL-3.0; its artwork has various licenses. Use its credits export and follow the licenses for each selected asset before distributing generated sprites. The character designer uses a curated subset of the same sheets. Changes in the standalone generator do not affect your character.

Run `npm run check` to type-check and `npm run build` to create the static site in `dist/`. Run `npm run preview` to serve the production build locally.

With Node.js 22.18 or later, run `node --experimental-strip-types --test tests/*.test.ts` to check the character rules, wizard and levels.

### Level editor

Select **Chief's House** in the editor toolbar or import [the two-room project](src/icarel/chiefs-house.json) to playtest the interiors directly. Both rooms use fixed 10×10 floors with a reserved stairwell. Edit props, NPCs, hidden walls, links and spawns in either view. The **Coconut workbench** prop includes bottles and cracked coconuts. Place the **Wine dresser** as a floor object and add **Seashell shelves** separately from the wall menu. Open **Wall decorations** to swap or clear artwork at fixed mounting points on each wall. The isometric preview turns to show the edited wall. Changes support undo and are saved in exported JSON. Press **F** at the front door to visit Icarel and **F** outside the cottage to return. Playtest adds this route at runtime when the doorway is clear and has no custom link. The furniture, wall and coconut crab sheets in `public/icarel` are original artwork generated for this project from the Icarel concepts.

Open **Dev tools → Level editor** to edit the Sun market example or create a named level from 1 to 500 tiles per side. The grid is a top-down plan. Drag to paint rectangular areas or hidden walls. Newer terrain covers earlier terrain. Erase removes one object, wall or whole area at a time. On the focused grid, use arrows to move, Space to start a rectangle and Enter to apply.

Switch between **2D** (top-down) and **3D** (isometric) at any time. Both views edit the same level and share undo history. Choose a surface or object from the illustrated palette, then hover or move with the arrow keys to preview placement. Use **A / E** or the rotation buttons to turn the 3D camera in quarter turns. Click the dot at the base of scenery to target its tile. Ramp arrows follow the camera, while their names refer to the top-down plan.

In either view, use the mouse wheel to zoom around the pointer. Right-drag or middle-drag to pan, or toggle **Pan** for left-button or touch dragging. Select an editing tool to leave Pan mode. **Fit level** returns to the full map. Large maps use simplified terrain and scenery at overview scale. Zoom in for elevation details and precise placement.

Maps larger than 32 tiles along either axis also have X and Y sliders and shortcuts to **Origin**, **Go to spawn** and **Far corner**. For a rectangle spanning multiple views, focus the grid, press Space on the first tile, right-drag to pan, then click the opposite tile. **Far corner** brings the resize arrow into view.

Drag the gold corner arrow to resize the map. The outline shows the proposed dimensions. Click the arrow or **Resize** to edit X (width) and Y (height) directly. The top-left corner of the 2D plan stays fixed. Expansion adds flat sand. Shrinking crops terrain and walls, removes objects outside the map and drops ramps that become too short for their rise. If the spawn is cropped, the nearest clear tile is selected. Review changes before applying or use Undo to restore the previous map.

For an Icarel-style approach, paint a height-2 terrace and draw a three-tile-long ramp on the adjacent sand. Set the ends to 0 and 2 and point uphill toward the terrace. Place scenery and click a clear tile with Spawn. **Playtest** uses the game camera and movement controls, with hidden walls active but invisible.

Select **NPC** and click a clear tile to create a character, or a gold **!** to edit one. Choose a name and appearance. Write the greeting in line 1 and use `{player}` for the player's name. Add lines and link replies with **Go to**. **End** closes the conversation, and lines without replies show Goodbye. **Next visit** changes the starting line for that NPC during play. **Disabled** leaves a reply visible but unavailable. Erase removes the NPC and its dialogue together.

Use **+ Scene** to add a map to the current project. Switch maps with **Scene**. Choose **Link**, pick a destination, and click a clear tile to place a turquoise arrow. Each link leads to the destination’s spawn. Add a link there for a return trip. **Erase** removes links. Playtest starts in the selected scene. Approach an arrow and press **F** or tap the destination to travel.

Export JSON before leaving the page. A multi-scene project saves as version 2 with all scenes, links and the selected scene. Select several files together in **Import JSON** to combine existing maps into one project. Import JSON restores the level for editing or playtesting. Version 1 stores the name, width, height, spawn, ordered areas, walls, objects and optional NPCs with dialogue. Positions use zero-based tile coordinates from the top left. Levels stay local and do not replace Icarel.

## GitHub Pages

The included workflow builds and deploys pushes to `main`. In the repository's **Settings → Pages**, select **GitHub Actions** as the build and deployment source. The build uses relative asset paths so it can be served from a repository subpath. Once deployed, the default address is `https://<organization>.github.io/<repository>/`.
