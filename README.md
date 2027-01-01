# What Looms Below

A TypeScript browser RPG in development.

## Starting locations

The exploration link on a new or saved character sheet follows the character's background. Acolytes start in the shared bedroom of a blue-stone chapel (`?chapel`). Criminals, Sages and Soldiers start in Icarel. The separate **Explore Icarel** shortcut always opens the village.

Walk with ZQSD, the arrow keys or the touch pad. In the bedroom and chapel, **A/E** rotate the camera through four views. Nearby doors and people light up. Press **F** to travel, **E** to talk, or tap the prompt. When E is assigned to conversation, the right rotation button still turns the camera. Walk around the central moon monument to hear Father Pomic preach about Vula, goddess of the moon. The carved door to Father Pomic’s room behind the pulpit is locked. Outdoors the garden and bay use fixed views. Reduced motion pauses the priest’s gestures, quills, swaying fronds, water, reflections and drifting clouds. Follow the steps down from the chapel and turn right to reach the stream. Cross the footbridge for the crops or follow the stream north to find Varkin. He turns to face you during conversation. Reloading returns you to the bedroom.

## Explore Icarel

Select **Explore Icarel** in the character creator or open `?icarel` on the game URL. The prototype uses the character saved in this browser on the same origin, or the starter Fighter if there is no save. Walking does not change your save.

Use **ZQSD** or the **arrow keys** to move relative to the screen, **A / E** to rotate in quarter turns, and **G** to toggle the grid. Touch controls appear on small screens and touch devices. Hold two directions together to walk along a grid edge. The two stairways lead to the hall and the cottage. You can also walk out onto the pier.

At the cottage above the short stairs, approach Chief Gourd and press **E** or tap his name to talk. While a name is visible, use the on-screen clockwise button to rotate right. Choose a reply with the arrow keys and Enter, or click it. Backspace returns to the previous uncommitted choice or closes the conversation. Escape closes it immediately. After accepting, close the conversation and press **F** or tap **Chief's House** near the cottage. A mint outline marks nearby entrances, including the doormat when the camera hides the door. Walk to the stair rail on the right and use **F** to enter **Coconut Storage**. After defeating the crabs, use **F** at the stairs to go back up and at the woven doormat to return to Icarel. The quest and greeting persist between scenes until you reload or leave the game.

### Coconut Storage battle

Entering the cellar starts a fresh encounter. The hero rolls a d20 plus their Dexterity modifier and adds proficiency with Alert. The coconut crabs share a d20 roll and take individual turns in map order. The hero wins ties. Portraits on the left show initiative order from top to bottom. A gold frame and arrow mark the current turn, matching the gold ring on the map. A health bar beneath each portrait shows remaining HP. Only your portrait shows current and maximum HP as numbers. Hover over a portrait or a character on the map to highlight the portrait and the occupied grid tile in mint. You can also Tab through the portraits. The bottom bar shows the round, active participant and remaining movement.

The grid stays visible during battle. Mint tiles show every destination within your remaining movement. Hover over one to preview the route in gold. Each dot marks one square. Click or tap a tile to walk there, or press a direction once per step. Press two directions together to follow a grid edge. Diagonal steps cost the same as straight steps and require both sides of the diagonal to be clear. Select **End turn** even if you have movement left. Use **Dash** instead of **Attack** to add your Speed to your remaining movement for this turn, even after moving. A crab that can get beside a hero using its regular movement attacks. Otherwise it uses Dash to follow the cheapest available route for up to 15 more feet of movement, stopping beside a hero without attacking. A coconut crab is a Small Beast with AC 10, 5 HP and speed 15 ft.

Leaving an opponent’s 5-foot reach can provoke an **opportunity attack** just before the step. Crabs react automatically. For each eligible hero, choose a melee weapon and **Use reaction**, or **Pass** to save the reaction. A knockout cancels the move. Reactions refresh at the start of each combatant’s own turn. Hover over an initiative portrait to check availability.

Whenever a crab dies, each surviving crab independently has a 65% chance to flee on its next turn. It uses Dash to get as far as possible from the nearest hero, then resumes normal behavior on later turns. Fleeing can provoke opportunity attacks.

**Dodge** spends your action. Until your next turn starts, visible attackers have disadvantage against you, including on opportunity attacks, and you have advantage on Dexterity saves. A blue shield on your portrait marks Dodge. The benefit ends if you are incapacitated or your Speed drops to zero. Spending all your movement is fine.

**Disengage** spends your action and prevents your movement from provoking opportunity attacks for the rest of this turn. You can use it after moving, before taking the step that would leave an enemy's reach.

Each combatant has one bonus action per turn, separate from their main action. An injured Fighter can use **Second Wind** to regain 1d10 + 1 HP, up to maximum HP. The button shows remaining uses. Each fresh encounter starts with two uses per Fighter. Rest recovery is not yet modeled.

Choose a known attack cantrip under **Cantrips** in the weapon menu and press **Cast**. Casting spends your action without using a spell slot. The menu shows range and either an attack bonus or the target's saving throw DC. Class, Pact of the Tome, species and Magic Initiate choices use their own spellcasting abilities. Utility and defensive spells stay out of this menu. Opportunity attacks remain melee weapon attacks.

**Acid Splash** centers on a selected enemy. Everyone within 5 feet, including allies and the caster, makes a separate Dexterity save. **True Strike** uses the chosen weapon and deals radiant damage. Choose a damage type for **Sorcerous Burst** before casting. **Produce Flame** also spends a bonus action to light the flame on first use. With a suitable weapon, **Shillelagh** has its own bonus action button and adds an enchanted attack for 10 rounds.

A Coconut Crab uses **Withdraw** after dashing if it ends up next to a standing hero. After attacking, even on a miss, it withdraws if it moved this turn or is still next to a standing hero. Its eyes remain visible above the coconut, and its AC increases from 10 to 12 until it moves or attacks.

Choose a weapon in the bottom bar. The first weapon in your class kit is equipped by default, followed by any background weapons. If you took only gold, use an unarmed strike. The numbers next to a weapon show the attack bonus and damage. Versatile weapons use two hands when possible. A thrown spear uses a d6. Bows and thrown weapons have disadvantage at long range. An enemy within 5 feet (including diagonally) gives you disadvantage on ranged weapon and spell attacks, even against a different target. Dashed red markers indicate this penalty. Roll two d20s and keep the lower, even with multiple sources of disadvantage. The battle log shows both dice. Melee attacks and saving throws are unaffected. Ammunition and depletion of thrown weapons are not tracked.

Select **Attack** before or after moving to highlight all enemies in range. Click or tap a highlighted enemy on the map or its orange portrait in the initiative list, or use Tab and Enter. Press **Escape** or select **Cancel** to return to movement without spending your attack. A miss also spends the attack. The die shows the natural roll. The **Battle log** in the upper right groups attacks by round. Each entry names the attacker, target and weapon, gives the final roll including modifiers, and describes the outcome without revealing enemy stats. Crabs attack adjacent heroes with Claw (STR 6, +0 to hit, 1d4−2 damage, minimum zero). At zero HP a combatant leaves the encounter. Defeat all crabs to walk freely, or choose **Retry** after a defeat to reset positions and HP and roll initiative again. Combat does not overwrite your saved character.

The canvas renderer projects a shared 3D terrain map and depth-sorts directional 2D sprites. Icarel uses the [art bible](ART-BIBLE.md) for its thatched buildings, market, foliage, furniture and wall ornaments. Reef clusters and cast shadows rotate with the village. In Chief’s House and Coconut Storage, window light and lantern pools follow the floor plan. The hero uses the same illustrated roster, colours and eight directions as the character creator.

Trees sway and waves move while the village is visible. Enable reduced motion on your device to stop these animations.

**Definitely Our Town** starts on your first move, view change, or click in Icarel. Use the music button to pause or resume. The browser remembers your mute setting. The introductory section plays once, then the track repeats from its embedded loop point.

Original music by [Marllon Silva (xDeviruchi)](https://www.youtube.com/xdeviruchi), from the [16-Bit Fantasy & Adventure Music Pack](https://xdeviruchi.itch.io/16-bit-fantasy-adventure-music-pack). The track is licensed for use in the game. Do not redistribute it as standalone music.

## Character creation

When a group requires distinct choices, selecting an option disables it in the other dropdowns. Clear or change the selection to free it again. Wizard spellbook and prepared spell choices remain separate.

Create a level 1 character from any of the twelve SRD classes using the nine species and four named backgrounds in the SRD. The creator covers general information, species and appearance, class and skills, origin, ability scores, and level-one class choices. Step 2 offers five faces per species, shared across all classes. Pick a face, then choose skin, hair (horns for Dragonborn), two outfit colours and a portrait frame. Preview neutral, happy, embarrassed and angry expressions on the portrait. The overworld face stays neutral. The preview changes running direction every two seconds across eight headings and stands still with reduced motion. Older saves map the previous three gender options to faces 1–3. Legacy facial adjustments are ignored. Skills and tools already granted by the background, class or earlier choices are greyed out. Changing an earlier selection clears conflicting later picks. Step 2 explains heritage choices before the visual editor. Size follows species automatically. Portrait backgrounds and frames follow species and lineage unless you choose one of five generic themes. Choose Automatic to follow lineage again. Navigate back to revise earlier choices. The resulting character is saved in this browser's local storage and can also be downloaded as JSON. Saving a new character replaces the previously saved character on that device.

Step 3 shows a short example and the usual ability check for each chosen class skill. Compare the class equipment packages and the gold-only option side by side.

Step 4 explains background gear, languages, gaming sets and Magic Initiate spells. Step 5 previews scores after background increases, including modifiers, trained skills, saving throws and starting hit points. Monks finish on Step 5. Classes with remaining level 1 choices continue to Step 6. Each choice shows a short scene and its level 1 rules. Weapon lists show mastery properties, Rogue Expertise lists trained skills, and spellcasters see attack bonuses, save difficulty and slot recovery.

The creator records starting equipment and class and species features; it does not yet provide an equipment shop, a complete interactive character sheet, custom backgrounds, or level advancement. Rolled ability scores use four dice with the lowest discarded; rolls can be rerolled or swapped between abilities.

Each background shows its feat, eligible ability increases, and proficiencies. When using point buy, the ability step tracks the points spent and remaining and warns when the 27-point budget is exceeded.

The opening oracle asks for a name (default “Intrepid Hero”). Species and class cards show three portraits each. Background cards show three animated sprites with Pause and Walk controls and respect reduced motion. Hover or focus a card to hear about life on Tewse. Select it to read the level 1 rules, then confirm your species, class and background in turn. On touchscreens the same lore appears with the rules. Back revisits the previous choice. General returns to the name prompt. Only confirming a different choice resets its dependent fields. The oracle artwork was generated for this project with OpenAI image generation.

## Art direction

The [cast studies](ART-BIBLE.md#cast) guide player portraits and animated sprites. Each class has a front, profile and rear costume in [outfits.png](public/outfits.png). Portraits use a fixed three-quarter view. The adventurer settles into a three-quarter pose when facing down at rest and looks straight ahead when walking down. Each class has a separate mantle or tunic with a moving hem, worn over articulated limbs. Both views share the same illustrated identity and outfit colours. The character creator, exploration and arena share these designs. The two existing NPC looks use paired bodies and dialogue portraits from [villagers.png](public/icarel/villagers.png). Chief Gourd carries a gourd staff and the human ranger carries a citrus basket. Their sheet regions and foot anchors are defined in [npc-art.ts](src/icarel/npc-art.ts).

See the [art bible](ART-BIBLE.md) for the new visual direction and [player studies](concept-art/player-studies.png) for matching portraits and full bodies. These are concept references. The following describes the current playable implementation.

Combat uses idle, walking and attack animations for both sides. Reduced motion skips those animations. The designer previews the same 128 × 144 frames used in exploration and combat. Use Step to inspect individual walking frames. Gnomes and Halflings are shorter, Dwarves are shorter and broader, Goliaths are taller, and Elves are slimmer. Select an arrow to change direction or pause the walk to inspect a pose. The preview starts paused when reduced motion is enabled. The primary and secondary colors dye the class costume’s main fabric and trim. Leather straps, metal and fur retain their material colours. Changing class updates default colors and keeps custom dyes.  See the [artwork credits](public/sprite-credits.txt) for artists, licenses and modifications. The creator, gallery and game share cartoon overworld faces and class outfits. The detailed three-quarter portrait and simpler sprite share your feature choices and fit adjustments. The walk uses articulated hips, knees, shoulders and elbows, with the same cadence in the designer and exploration. The default is Neutral.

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

## Two-weapon fighting and mastery

After attacking with a Light weapon, choose a different Light weapon for one extra attack this turn. Two separate daggers or handaxes qualify. **Off-hand** costs a bonus action. A shield or a hand holding a grapple prevents it. You can move between attacks. The extra attack omits positive ability damage unless you have the Two-Weapon Fighting style. Negative modifiers still apply.

The weapon picker shows mastery only for weapons you trained with and own. The battle log reports the effects.

| Mastery | Combat effect |
| --- | --- |
| Cleave | After a melee hit, choose a second enemy adjacent to both you and the first target before moving. Omit positive ability damage. On an opportunity attack, select the secondary target in the reaction prompt. |
| Graze | On a miss, deal damage equal to your attack ability modifier, minimum zero. |
| Nick | Use the mastered weapon for the Light follow-up to keep your bonus action. |
| Push | Choose 0, 5 or 10 feet before attacking. Obstacles and occupied tiles stop the push. |
| Sap | The target has disadvantage on its next attack before your next turn. |
| Slow | A damaging hit reduces Speed by 10 feet until your next turn. Repeated Slow hits do not stack. |
| Topple | On a hit, the target makes a Constitution save or falls prone. |
| Vex | A damaging hit gives you advantage on your next attack against the same target before the end of your next turn. |

Uncheck **Use mastery** to skip Graze, Topple or Slow. Cleave and Light attacks are optional and cannot chain.

To try **Vex** and **Nick** together in the arena, place a Fighter with **Twin blades**. Attack with the shortsword first, then use the scimitar for the Nick attack. If the first hit damaged the same target, the second attack gets advantage unless a source of disadvantage cancels it. Starting with the scimitar makes the shortsword follow-up cost a bonus action instead.

## Level 1 combat spells

In Arena setup choose prepared **L1** spells alongside cantrips before placing a caster. In the campaign the same battle controls read the character's prepared spells and Magic Initiate choices. At level 1, spellcasting classes start each encounter with two slots, except Warlocks who have one. Rangers also have two free Hunter’s Mark casts. Free uses are spent first. A caster can spend one slot per turn and can still use cantrips when out of slots.

Choose a spell and press **Cast L1**. Hover or focus a target to see the affected creatures. Area spells aim at a creature and can hit allies. For Bless and Bane choose up to three targets. For Magic Missile you can click the same target repeatedly. **Cast now** sends any remaining darts to your last target. Escape cancels before casting.

**Arm** sets up a reaction (Shield, Hellish Rebuke) or an on-hit bonus action (Divine Smite, Searing Smite, Ensnaring Strike). Arming is free. The first valid trigger automatically spends the resource. **Disarm** cancels the setup. On-hit selections last through this turn and reactions until your next turn. Shield only triggers when +5 AC can stop a hit.

**◆** marks concentration. Choose **End** to release it, or cast a different concentration spell to replace it. Damage triggers a Constitution save against half the damage rounded down, minimum 10 and maximum 30. Temporary HP absorb damage without skipping this check. Incapacitation ends concentration immediately. The log shows saves, and initiative shows concentration and effects. Fog, vines and grease also mark the floor.

The current combat list has 39 spells including Hunter’s Mark. Command uses Halt, Hex penalizes Dexterity checks, Chromatic Orb chooses the first eligible secondary enemy, and Dissonant Whispers uses straight-line retreat without opportunity attacks. Goodberries stay with their caster. The game assumes components are available. Exploration, inventory, summon and illusion mechanics remain separate work.

The original concept illustration is in [level-one-concept.png](concept-art/icarel/level-one-concept.png) and the 16-frame pixel effect sheet is in [level-one.png](public/icarel/level-one.png). Both were generated with OpenAI image generation for this game.

## Utilize

Start the default Arena battle with the Fighter beside the red pickaxe lever. Choose **Utilize** within 5 feet to spend your action and open the stone door. The handle turns turquoise. Use it again on a later turn to close the door. An occupied doorway prevents closing and costs no action. The lever provides half cover. The stone door and posts block movement and sight, while the open center allows passage and attacks.

In setup, choose **Pickaxe lever + stone door** to move or restore the linked pair. The door is four tiles along +Y from the lever and needs three empty tiles in a row. Erasing either removes both. Restart resets the door to closed. The four original sprite frames in `public/icarel/mine-gate.png` were generated for this game with OpenAI image generation.

## Help

With another living hero in the party, choose **Help** and select a target within 5 feet on the map or in initiative order. Cancel with Escape before choosing to keep your action. Help spends the main action. Unused assistance expires at the start of the helper’s next turn.

- **Distract** an enemy to give the next ally who makes an attack roll against it advantage. The ally may attack from a distance. An opportunity attack counts. The helper’s own attacks and effects that require saving throws leave the distraction in place.
- **Stealth** lets a hero proficient in Stealth assist an adjacent ally’s next Hide check. The ally may move into concealment before rolling.
- **Medicine** lets a proficient hero assist another conscious ally's next first aid check. Arena Clerics have Medicine training. When trained in both skills, use the skill selector beside Help.
- **First aid** is available to everyone. Choose a dying ally to attempt a DC 10 Wisdom (Medicine) check. Success stabilizes them at 0 HP. A failed check leaves their saves unchanged.

Assistance cancels disadvantage and is consumed on the roll even if it fails. Multiple helpers cannot grant extra dice.

## Death saving throws

At 0 HP a hero falls unconscious and prone, stays in initiative and automatically rolls a death save at the start of each turn. The portrait tracks successes (S) and failures (F). A 10 or higher succeeds. Three successes stabilize the hero and three failures kill them. A natural 1 counts as two failures. A natural 20 restores 1 HP and the hero can act immediately.

Stabilizing clears the counters. Stable heroes skip turns. Damage at 0 HP ends stability and adds a failure, or two on a critical hit. Excess damage equal to or greater than maximum HP kills outright. Crabs focus on conscious heroes. If everyone falls, saves continue until someone revives or all survivors are stable. If enemies remain at that point, the party loses. After victory, the game skips ahead and each stable hero regains 1 HP after 1d4 hours.

## Hide and sightlines

Hover over **Hide** or focus it with the keyboard to preview enemy sight. Click it to pin the overlay while walking. Point at a reachable tile to inspect that destination, or move off the board to inspect your current tile. Solid red lines and open eyes identify enemies with a clear view. Dashed mint lines and crossed eyes show broken sightlines. Press Escape to close the preview without spending an action.

- A crescent marks reachable darkness. Purple tiles with a slash are dim. Dim light alone is insufficient.
- A mint shield marks reachable cover that conceals you from every enemy. Heroes can duck behind barrels and pillars, or storage bins, the workbench and the wreck in the cellar. Crates and intervening creatures give insufficient cover.
- **Hide here** spends the action on a DC 15 Dexterity (Stealth) check from your actual position. Chain mail imposes disadvantage. The check includes proficiency and expertise where applicable.

A hidden hero's Stealth total becomes the Perception DC. Crabs pursue known heroes and search by sound when everyone is hidden. Entering an exposed square, being found, attacking or casting a verbal spell reveals you. Unseen attackers have advantage, attacking a target you cannot see imposes disadvantage, and opportunity attacks require sight. Ordinary darkness uses fixed shadow patches in the arena and shadowed corners in the cellar. Darkvision and the light from Produce Flame and Starry Wisp affect visibility.

## Shove, Grapple and Prone

Choose **Unarmed actions** in the attack picker and select an adjacent enemy. The target uses its better Strength or Dexterity save against 8 + proficiency bonus + Strength modifier. Monks can use Dexterity. A tie resists the attempt. These options spend the Attack action even on a successful save.

- **Shove 5 ft** pushes the target straight away without provoking opportunity attacks. A blocked landing square prevents that push.
- **Knock Prone** gives attackers within 5 feet advantage and more distant attackers disadvantage. Prone creatures have disadvantage on their attacks. Opposing modifiers cancel. Crabs stand on their next turn if able.
- **Grapple** sets the crab's Speed to zero. Moving drags it at a fixed offset for an extra 5 feet per square. Both paths must be open. Use **Release** during your turn to let go for free. Each held crab spends its action trying to escape with Acrobatics. A grapple also ends if the grappler falls or the target is pushed out of reach.

The current equipment model allows one grapple per hero. Grabbing frees a hand automatically. Two-handed weapons are unavailable during a hold, and a shield leaves only unarmed strikes for physical weapon attacks. Crabs are Small and within the grapple and shove size limit for every playable hero.

**Drop prone** costs no action. Crawling costs an extra 5 feet per square. **Stand up** costs half your Speed rounded down. These movement costs add to the cost of difficult terrain.

## Combat arena

Open **Dev tools → Arena** to set up a 64 × 64 battle. Choose a hero class, Coconut Crab or Harpy and click to place or replace a unit. Pick prepared level 1 spells and class combat cantrips before placing each caster. Right-click or use the eraser to remove one. Use the arrow keys and Enter for keyboard placement. Heroes automatically train their first eligible kit weapons up to their class limit. Fighters can switch between Standard, Twin blades, Paired axes and Heavy before placement. Twin blades and Paired axes use Two-Weapon Fighting. Other classes use the first class kit. The arena uses fixed Human Criminal test stats (STR 14, DEX 17, CON 12, INT 16, WIS 14, CHA 16).

The arena opens with a Fighter, two Coconut Crabs and six cover objects. Pick a crate, barrel or pillar from the placement menu to add or replace cover. All three block movement. Erase them like units or use **Clear** to remove all units and cover. Drag the map or click the overview to pan, press A/E to rotate, and use **Center** to return to the active unit.

Cover is checked from attacker to target along a line between tile centers. Touching only a corner does not count. A creature or crate grants half cover (+2 to AC and Dexterity saves), a barrel grants three-quarters cover (+5), and a pillar grants total cover, preventing direct targeting. Only the strongest cover applies. Target badges show the applied bonus. Sacred Flame ignores partial cover. Rotate the camera to see behind props without changing the cover calculation.

Loose slate marks difficult terrain. Entering a rocky square costs 10 feet, including diagonals. Returning to clear floor costs 5 feet. Reachable rocks have amber outlines. Route previews and crab movement use the cheapest available path, including during Dash and flight. The original concept and source art are in `concept-art/icarel`, with the 56 × 28 transparent sprite in `public/icarel/loose-rocks.png`.

Start with at least one unit per side. The arena uses the in-game battle panel, movement previews, dice, animations and automatic enemy turns. Click a mint tile to walk or use ZQSD / arrows, combining keys to move along a diamond edge. Choose a weapon and press **Attack**, then select a target on the map or in initiative order. **Restart** rerolls initiative from the original positions. **Edit setup** restores those positions for changes. Setups last until the page reloads.

The Harpy is a CR 1 SRD 5.2.1 enemy with Claw and Luring Song. In the arena it flies using its 40-foot speed and ignores difficult ground, but remains on the two-dimensional grid and respects solid obstacles and occupied tiles. Luring Song consumes its action, charms eligible heroes within 300 feet on a failed Wisdom save, and automatically draws them toward the singer on their turns. They repeat the save at the end of their turn and when damaged by another source; success gives immunity for the encounter. Damage and incapacitation can interrupt the harpy's concentration. The arena currently has no altitude, hearing/deafness or damaging terrain simulation; the harpy has separate four-frame hovering and flight loops, mirrored across camera views and aligned to a ground shadow. Reduced motion uses a still hovering pose. The camouflage is visual only.
