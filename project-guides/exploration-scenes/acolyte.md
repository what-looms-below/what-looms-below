# Acolyte route

Use the existing Acolyte start at `?chapel`. Other current backgrounds start in Icarel. Keep these setting details local to the chapel.

## Shared bedroom and chapel

- Use sober light and dark blue masonry with irregular stone shapes, lengths and occasional glassy obsidian highlights. Use rectangular timber door frames with solid backing, projecting lintels and jambs, a recessed door leaf and threshold. Check for stone peeking through the wood. Light enters through narrow vertical slits cut directly into exterior masonry below lintel height. They have no shutters, glazing or controls. Clip light to the cutaway. Avoid ornate arches and stained glass.
- The player shares the bedroom with three other acolytes. Keep four hammocks with one small footlocker underneath each, simple floor mats and one functional door to the main room. The opposite edge is a wall. Keep the shared partition windowless on both sides (bedroom y=0, chapel x=0).
- Preserve the taller hall’s cutaway view. Use small grey cobbles with occasional star inlays, lunar banners interspersed with raised bronze moon-phase offerings with visible cast edges and shadows, wide five-tier bookcases covering most of each wall with books, scroll stacks and religious objects and a central carved stone crescent.
- Back the full bookcase face with dark wood so no masonry appears between the uprights and side panels in either projection.
- Two seated acolytes copy books with moving quills. The scribe near the bedroom is an elf with long blond hair and pointed ears. Match both camera rows and the portrait. Father Pomic, the male gnome head priest, gestures at the pulpit and preaches about Vula, goddess of the moon. Leave a path behind him to the locked door to Father Pomic’s room carved with Vula’s emblem. Keep the name and locked state visible. Keep the bedroom and garden exits distinct.

## Garden and overlook

- Match the narrow light slits outside on either side of the entrance. Use a pyramidal blue stone roof with black and white stone inlays climbing toward a silver crescent. Scale the whole building so the clear opening is a little taller than the hero. Keep the entrance aligned with the steps and travel trigger. No bell tower or tiled roof. Block the unused lower path. Preserve the stream, bridge and mixed crops on the far bank. Follow the stream north to the cliff.
- The overlook shows jungle below, a sweeping bay, ocean and scattered small islands. Animate palms and running water in the garden, then surf, sun glints, drifting clouds and the waterfall on the right at the bay. Place a small crescent shrine to Vula with fruit, candles and flowers on the left of the clearing. Leave the grass in front accessible. Keep the nearer ledge dry. Feed the main waterfall from a visible spring among rocks on the right. Carry the waterfall through the bottom edge in still and moving frames, with spray alongside it.
- Varkin is the third acolyte, the player's human male friend. He admires the view until addressed. Test him from both sides, check that waves never cross his hair, and confirm the portrait matches the speaking pose.

## Playtest

Use ZQSD or arrows, A/E for indoor rotation and F for travel. Near a speaker E talks and the right rotation button remains available. Check the nearest prompt, locked door, all dialogue dismissals and return arrivals. Outdoor views are fixed. Inspect src/chapel/rooms.ts, geometry.ts, interior.ts, details.ts, figures.ts, motion.ts, art.ts and play.ts alongside tests/chapel.test.ts. Run the full tests, npm run check and npm run build.
