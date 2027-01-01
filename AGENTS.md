# Agent guidance

## Project

What Looms Below is a TypeScript browser game, built as static files for GitHub Pages. Game design is not yet defined: ask before inventing major mechanics, story, or dependencies.

The game includes a level-one character creator, Icarel exploration and dialogue, tactical combat, and development tools including a level editor, sprite creator and arena. Consult `README.md` and the relevant code for current behavior; features are still evolving. Character and combat rules are based on SRD 5.2.1, referenced in the README.

## Project workflows

Before generating or revising any artwork, read [ART-BIBLE.md](ART-BIBLE.md) and inspect its project examples. Use it for current visual direction across levels, players, NPCs and enemies.

The bible supersedes older GBA styling in the art and camera guides. For level work check the route and landmark from each view. For players and NPCs compare silhouette, fastenings and colours across both scales. For combat check idle, movement and attack poses against arena overlays.

Read the relevant guide before work in these areas. The project skills live in `.agents/skills/` and `project-guides/`.
Some guides still reference the former `skills/` location; resolve those references under `.agents/skills/` instead.

- [Exploration scenes](project-guides/exploration-scenes/SKILL.md) covers background starts, camera rotation, layering, ambient animation, NPC interactions and the Acolyte route. Read it alongside the relevant art and dialogue guides for exploration work.
- `.agents/skills/game-art/SKILL.md`: concept art, pixel art and game assets.
- `.agents/skills/wlb-concept-art/SKILL.md`: detailed concept-art and four-camera workflow, including a projection helper.
- `.agents/skills/wlb-pixel-levels/SKILL.md`: turning concepts into editable levels and assets, including a level validator.
- `.agents/skills/srd-rules/SKILL.md`: researching and implementing SRD rules.
- `.agents/skills/github-pages/SKILL.md`: committing, pushing and verifying deployments when requested.
- `.agents/skills/what-looms-below-release/SKILL.md`: detailed release workflow and live-site verification helper.
- `.agents/skills/combat-testing/SKILL.md`: combat changes and arena validation.
- `.agents/skills/level-and-dialogue/SKILL.md`: scenes, the level editor and NPC dialogue.
- `.agents/skills/character-creator/SKILL.md`: character creation and sprites.
- `.agents/skills/local-preview/SKILL.md`: start the game locally and open it in ChatGPT for hands-on verification.

Every enemy must have a looping idle animation and a distinct movement animation, verified in the arena at gameplay scale. Match the creature's locomotion: flying enemies hover at idle and animate flight during movement. Keep shadows and logical tile positions stable and provide a readable still pose for reduced motion.

## Branches and pull requests

For every requested commit, push or deployment, create a dedicated branch from the current remote base and present the branch and pull request to the user. Push the branch and open a pull request when publication is requested; do not commit or push directly to main. Merge or deploy only when the user has requested it, after satisfying review and branch protection requirements. Report the branch name and pull request URL.

## Releases

For releases, follow [RELEASE.md](RELEASE.md) first. Prefer the Git CLI and automatically fall back to the GitHub connector if the CLI is blocked. Check the actual remote branch before publishing, verify the release tree, then monitor and verify GitHub Pages. This workflow takes precedence over conflicting release guidance.

## Code style

- Write readable, strict TypeScript with descriptive names and small, focused modules.
- Use objects and classes when they encapsulate state or behavior; prefer composition and clear interfaces over deep inheritance or unnecessary abstraction.
- Separate game rules and state from rendering, input, and browser APIs so they can be tested independently.
- Avoid `any`, hidden mutable global state, magic numbers, and premature optimization. Explain non-obvious decisions in comments.
- Keep accessibility, keyboard input, responsive layout, and reduced motion in mind as features are added.
- Do not commit secrets, generated output, or dependencies. Keep third-party assets licensed and document attribution.

## Working practices

- Read the existing code and preserve established conventions before changing it. Inspect the working tree and preserve unrelated work.
- Make focused changes, update the README when setup or behavior changes, and add meaningful tests for game rules and regressions.
- Run `npm run check` and `npm run build` for code changes. Report checks that could not be run.
- GitHub Pages serves this project under a repository subpath. Preserve relative asset paths and test deployment when changing build or routing configuration.
- Never assume a server, secret environment variables, or persistent backend is available in the deployed game.
